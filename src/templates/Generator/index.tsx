'use client';

import { assemblySteps } from '~/utils/assembly';
import { useRef, useState, type ReactNode } from 'react';
import { ShapeRail } from '~/organisms/ShapeRail';
import { downloadBlob, patternFileName } from '~/utils/download';
import { getMaterial } from '~/utils/materials';
import { SITE, shapePath } from '~/utils/seo';
import { exportSummary, formatFact, materialLabel } from '~/utils/patternText';
import { getShape, type ShapeSlug } from '~/utils/shapes';
import { toSearch, type Search } from '~/utils/shareUrl';
import { patternSvg } from '~/utils/svgExport';
import { ExportBar, type ExportStatus } from './components/ExportBar';
import { Frame } from './components/Frame';
import { GuideSlot } from './components/GuideSlot';
import { Main } from './components/Main';
import { SettingsForm } from './components/SettingsForm';
import { Side } from './components/Side';
import { Stage } from './components/Stage';
import { useGenerator } from './hooks/useGenerator';
import { useReached } from './hooks/useReached';
import { useUrlSync } from './hooks/useUrlSync';

export interface GeneratorProps {
  slug: ShapeSlug;
  /** The page's query: a shared link's settings, or none. */
  search?: Search;
  /** The shape's written guide, shown under the settings. */
  guide?: ReactNode;
  /**
   * Starting settings for a page about one build, in a share link's keys.
   * Plain data, so a server page can hand it over.
   */
  preset?: Record<string, string>;
  /** The title card's name when it isn't the shape's, e.g. "Bracer". */
  title?: string;
  /** The page's own path when it isn't the shape's, for its links and QR code. */
  path?: string;
}

const NO_SEARCH = new URLSearchParams();

/** On a phone the share sheet beats a clipboard nobody can see. */
const canShareSheet = () =>
  typeof navigator.share === 'function' &&
  window.matchMedia('(pointer: coarse)').matches;

export const Generator = ({
  slug,
  search = NO_SEARCH,
  guide,
  preset,
  title,
  path,
}: GeneratorProps) => {
  const shape = getShape(slug);
  const {
    state,
    dispatch,
    edited,
    input,
    errors,
    pattern,
    layout,
    paper,
    stale,
  } = useGenerator(slug, search, preset && new URLSearchParams(preset));
  useUrlSync(state, edited);
  const [edge, setEdge] = useState(shape.fields[0].edge);
  const [status, setStatus] = useState<ExportStatus>('idle');
  const [making, setMaking] = useState(false);
  const material = getMaterial(state.material);
  const label = materialLabel(material, input.thicknessMm);
  const summary = exportSummary(layout, paper);
  const litField = shape.fields.find(field => field.edge === edge);
  const pagePath = path ?? shapePath(slug);
  /** This exact pattern on this page, so a use page's link opens it again. */
  const linkTo = (origin: string) => `${origin}${pagePath}?${toSearch(state)}`;
  const guideRef = useRef<HTMLDivElement>(null);
  const readingGuide = useReached(guideRef);

  const onPdf = async () => {
    setMaking(true);
    try {
      const [{ patternPdf }, headingFont] = await Promise.all([
        import('~/utils/pdfExport'),
        // Without the display face the headings fall back to Helvetica Bold.
        fetch('/fonts/BigShoulders-Black.ttf')
          .then(response => (response.ok ? response.arrayBuffer() : undefined))
          .catch(() => undefined),
      ]);
      const bytes = await patternPdf(
        layout,
        paper,
        {
          title: `${title ?? shape.name} pattern`,
          materialLabel: label,
          unit: state.unit,
          link: `${SITE.url}${pagePath}`,
          share: linkTo(SITE.url),
          notes: pattern.notes,
          assembly: assemblySteps(pattern.pieces),
        },
        headingFont,
      );
      downloadBlob(
        new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
        patternFileName(slug, 'pdf', paper.id),
      );
      setStatus('done');
    } catch {
      setStatus('failed');
    } finally {
      setMaking(false);
    }
  };

  const onShare = async () => {
    // This host, so a link copied from a local or preview build opens there.
    const url = linkTo(window.location.origin);
    if (canShareSheet()) {
      const shared = await navigator
        .share({ title: `${title ?? shape.name} pattern`, url })
        .then(() => true)
        // Dismissing the sheet is an answer; any other failure falls back.
        .catch(
          (error: unknown) =>
            error instanceof DOMException && error.name === 'AbortError',
        );
      if (shared) return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setStatus('copied');
    } catch {
      setStatus('copyFailed');
    }
  };

  const onSvg = () =>
    downloadBlob(
      new Blob([patternSvg(layout, label)], { type: 'image/svg+xml' }),
      patternFileName(slug, 'svg'),
    );

  return (
    <Frame>
      <ShapeRail active={slug} />
      <Side>
        <SettingsForm
          shape={shape}
          state={state}
          errors={errors}
          dispatch={dispatch}
          onEdge={setEdge}
          facts={pattern.facts}
          notes={pattern.notes}
        />
        {guide && <GuideSlot ref={guideRef}>{guide}</GuideSlot>}
      </Side>
      <Main>
        <Stage
          shapeName={title ?? shape.name}
          summary={pattern.facts
            .slice(0, 2)
            .map(fact => `${fact.label} ${formatFact(fact, state.unit)}`)}
          model={pattern.model}
          layout={layout}
          highlight={edge}
          highlightLabel={litField?.label ?? 'Seams'}
          unit={state.unit}
          materialLabel={label}
          stale={stale}
        />
        <ExportBar
          pieces={summary.pieces}
          pages={summary.pages}
          paper={state.paper}
          onPaper={value => {
            setStatus('idle');
            dispatch({ type: 'paper', paper: value });
          }}
          onPdf={onPdf}
          onSvg={onSvg}
          onShare={onShare}
          status={status}
          making={making}
          disabled={stale}
          pinned={!readingGuide}
        />
      </Main>
    </Frame>
  );
};
