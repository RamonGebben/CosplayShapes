'use client';

import dynamic from 'next/dynamic';
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from 'react';
import { Box } from '~/atoms/Box';
import { Body, Caption, Heading } from '~/atoms/Typography';
import { VisuallyHidden } from '~/atoms/VisuallyHidden';
import { usePatternBuild } from '~/hooks/usePatternBuild';
import { PatternDrawing } from '~/molecules/PatternDrawing';
import { SegmentedControl } from '~/molecules/SegmentedControl';
import { SettingsForm } from '~/organisms/SettingsForm';
import {
  parseEmbedParams,
  type EmbedMode,
  type HostMessage,
} from '~/utils/embedProtocol';
import {
  generatorReducer,
  toBuildInput,
  type GeneratorAction,
  type GeneratorState,
} from '~/utils/generatorState';
import { getMaterial } from '~/utils/materials';
import { buildPattern } from '~/utils/pattern';
import { materialLabel, patternSummary } from '~/utils/patternText';
import { downloadPatternPdf } from '~/utils/pdfDownload';
import { SITE, shapePath } from '~/utils/seo';
import { getShape, type ShapeSlug } from '~/utils/shapes';
import {
  isReadableVersion,
  stateFromSearch,
  toSearch,
  type Search,
} from '~/utils/shareUrl';
import { Attribution } from './components/Attribution';
import { Bar } from './components/Bar';
import { BarButton } from './components/BarButton';
import { Frame } from './components/Frame';
import { ModelPane } from './components/ModelPane';
import { CompactOnly } from './components/CompactOnly';
import { PaneSwitch } from './components/PaneSwitch';
import { Panes } from './components/Panes';
import { PatternPane } from './components/PatternPane';
import { Root } from './components/Root';
import { SettingsPanel } from './components/SettingsPanel';
import { Stage } from './components/Stage';
import { Summary } from './components/Summary';
import { Unreadable } from './components/Unreadable';
import { postToHost, useHostMessages, useHostname } from './hooks/useHost';
import { useInView } from './hooks/useInView';
import { useResizeReport } from './hooks/useResizeReport';

const ModelView = dynamic(
  () => import('~/organisms/ModelView').then(module => module.ModelView),
  { ssr: false },
);

export interface EmbedProps {
  slug: ShapeSlug;
  /** The embed's query: a share link's settings plus the embed params. */
  search: Search;
}

const NO_SETTINGS = new URLSearchParams();

/**
 * Edits typed into a text field settle when the field is left or Enter is
 * pressed, so a host never hears about half a number.
 */
const TYPED: ReadonlyArray<GeneratorAction['type']> = [
  'dim',
  'diameter',
  'thickness',
  'seamAmount',
];

/** Whether a state's settings build a pattern as they stand. */
const builds = (state: GeneratorState) => {
  const { input, errors } = toBuildInput(state);
  return Object.keys(errors).length === 0 && buildPattern(state.slug, input).ok;
};

/** The settings a query asks for, and whether they could be read at all. */
const fromSearch = (slug: ShapeSlug, search: Search) => {
  const readable = isReadableVersion(search);
  const state = stateFromSearch(slug, readable ? search : NO_SETTINGS);
  return { state, readable: readable && builds(state) };
};

const payload = (state: GeneratorState) => ({
  shape: state.slug,
  search: toSearch(state),
  summary: patternSummary(state),
});

/**
 * A pattern for another site's page: the model and the flat pattern, and in
 * edit mode the settings and the PDF. It shows exactly what its query says,
 * never the visitor's remembered preferences, so everyone opening the same
 * embed sees the same pattern. See `utils/embedProtocol` for what it tells
 * the page around it.
 */
export const Embed = ({ slug, search }: EmbedProps) => {
  const shape = getShape(slug);
  const [params] = useState(() => parseEmbedParams(search));
  const [opened] = useState(() => fromSearch(slug, search));
  const [mode, setMode] = useState<EmbedMode>(params.mode);
  const [state, setState] = useState(opened.state);
  const [readable, setReadable] = useState(opened.readable);
  const { errors, pattern, layout, paper, input, stale } =
    usePatternBuild(state);
  const [edge, setEdge] = useState(shape.fields[0].edge);
  const [pane, setPane] = useState<'model' | 'pattern'>('pattern');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [webgl, setWebgl] = useState(true);
  const [making, setMaking] = useState(false);
  const [pdfFailed, setPdfFailed] = useState(false);
  const hostname = useHostname();
  const modelRef = useRef<HTMLDivElement>(null);
  const modelInView = useInView(modelRef);
  const onUnavailable = useCallback(() => setWebgl(false), []);
  useResizeReport();

  const editing = mode === 'edit';
  const label = materialLabel(getMaterial(state.material), input.thicknessMm);
  const summary = patternSummary(state);
  const query = toSearch(state);
  const fullPattern = `${SITE.url}${shapePath(slug)}?${query}&${new URLSearchParams(
    [['utm_source', 'embed'], ...(hostname ? [['utm_medium', hostname]] : [])],
  )}`;

  /** The last settings the host heard about, so nothing is sent twice. */
  const told = useRef<string>(undefined);
  const announced = useRef(false);
  const announce = useEffectEvent(() => {
    if (announced.current) return;
    announced.current = true;
    if (!params.protocolSupported)
      postToHost({ type: 'error', reason: 'unsupported-protocol' });
    if (!readable) postToHost({ type: 'error', reason: 'bad-settings' });
    if (!readable && !editing) return;
    told.current = query;
    postToHost({ type: 'ready', ...payload(state) });
  });
  useEffect(() => announce(), []);

  const [settles, setSettles] = useState(0);
  const settle = () => setSettles(count => count + 1);
  const tellChange = useEffectEvent(() => {
    // Half-fixed settings aren't saved; the next edit that builds is.
    if (Object.keys(errors).length > 0 || stale) return;
    if (query === told.current) return;
    told.current = query;
    postToHost({ type: 'change', ...payload(state) });
  });
  useEffect(() => {
    if (settles > 0) tellChange();
  }, [settles]);

  const dispatch = (action: GeneratorAction) => {
    setState(current => generatorReducer(current, action));
    setReadable(true);
    if (!TYPED.includes(action.type)) settle();
  };

  useHostMessages((message: HostMessage) => {
    if (message.type === 'set-mode') {
      setMode(message.mode);
      return;
    }
    const asked = new URLSearchParams(message.search);
    if (!isReadableVersion(asked)) {
      postToHost({ type: 'error', reason: 'bad-settings' });
      return;
    }
    const next = fromSearch(slug, asked);
    // The host already has these settings: saying "change" back would
    // bounce between two collaborators forever.
    told.current = toSearch(next.state);
    setState(next.state);
    setReadable(next.readable);
  });

  const onPdf = async () => {
    setMaking(true);
    setPdfFailed(false);
    try {
      await downloadPatternPdf({
        slug,
        layout,
        paper,
        pattern,
        name: shape.name,
        materialLabel: label,
        unit: state.unit,
        pagePath: shapePath(slug),
        share: `${SITE.url}${shapePath(slug)}?${query}`,
      });
    } catch {
      setPdfFailed(true);
    } finally {
      setMaking(false);
    }
  };

  const unreadable = !readable && !editing;

  return (
    <Root>
      <Frame $editing={editing}>
        {editing && (
          <SettingsPanel
            id="embed-settings"
            $open={settingsOpen}
            $surface="page"
            $border="hairline"
            onBlur={settle}
            onKeyDown={event => {
              if (event.key === 'Enter') settle();
            }}
          >
            <SettingsForm
              shape={shape}
              state={state}
              errors={errors}
              dispatch={dispatch}
              onEdge={setEdge}
              facts={pattern.facts}
              notes={pattern.notes}
            />
          </SettingsPanel>
        )}
        <Stage aria-label={`${shape.name} pattern`} role="region">
          {unreadable ? (
            <Unreadable
              $align="center"
              $justify="center"
              $gap="s"
              $padding="base"
              $surface="paper"
            >
              <Heading as="p" $align="center">
                This pattern’s settings couldn’t be read.
              </Heading>
              <Body $align="center">
                <a
                  href={`${SITE.url}${shapePath(slug)}`}
                  target="_blank"
                  rel="noopener"
                >
                  Open the {shape.name.toLowerCase()} generator ↗
                </a>
              </Body>
            </Unreadable>
          ) : (
            <Panes $layout={params.layout} $single={!webgl}>
              {webgl && (
                <ModelPane
                  ref={modelRef}
                  $surface="primary"
                  data-narrow-hidden={pane !== 'model'}
                >
                  {modelInView && (
                    <ModelView
                      model={pattern.model}
                      highlight={edge}
                      label={`${shape.name}, finished`}
                      onUnavailable={onUnavailable}
                      tapToTurn
                    />
                  )}
                </ModelPane>
              )}
              <PatternPane
                $surface="paper"
                data-narrow-hidden={webgl && pane !== 'pattern'}
              >
                {stale && editing && (
                  <Box $padding="xs" $surface="highlight">
                    <Caption role="status" $tone="inherit">
                      Showing the last pattern that worked. Fix the marked field
                      to update it.
                    </Caption>
                  </Box>
                )}
                <PatternDrawing
                  layout={layout}
                  title={`Flat pattern for the ${shape.name.toLowerCase()}, drawn to scale`}
                  highlight={edge}
                  unit={state.unit}
                  materialLabel={label}
                  detailed
                  padding={12}
                />
              </PatternPane>
            </Panes>
          )}
          {!unreadable && webgl && (
            <PaneSwitch>
              <SegmentedControl
                label="Show"
                options={[
                  { value: 'model', label: 'Model' },
                  { value: 'pattern', label: 'Pattern' },
                ]}
                value={pane}
                onChange={setPane}
              />
            </PaneSwitch>
          )}
        </Stage>
        <Bar
          as="footer"
          $wrap
          $gap="s"
          $paddingX="s"
          $paddingY="xs"
          $surface="page"
          $border="hairline"
          $borderSides="top"
        >
          <Attribution href={fullPattern} target="_blank" rel="noopener">
            <b>
              Cosplay<span>Shapes</span>
            </b>
            <span>Open full pattern ↗</span>
            <VisuallyHidden> (opens in a new tab)</VisuallyHidden>
          </Attribution>
          <Summary as="span" title={summary}>
            {summary}
          </Summary>
          {editing && (
            <>
              <CompactOnly>
                <BarButton
                  type="button"
                  $variant="secondary"
                  aria-expanded={settingsOpen}
                  aria-controls="embed-settings"
                  onClick={() => setSettingsOpen(open => !open)}
                >
                  {settingsOpen ? 'Done' : 'Settings'}
                </BarButton>
              </CompactOnly>
              <BarButton
                type="button"
                $variant="primary"
                onClick={onPdf}
                disabled={stale || making}
              >
                {making ? 'Making PDF…' : 'Download PDF'}
              </BarButton>
              {pdfFailed && (
                <Caption as="span" role="status" $tone="error">
                  The PDF could not be made. Try again.
                </Caption>
              )}
            </>
          )}
        </Bar>
      </Frame>
    </Root>
  );
};
