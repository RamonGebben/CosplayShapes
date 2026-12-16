'use client';

import { useRef, useState, type ReactNode } from 'react';
import { ShapeRail } from '~/organisms/ShapeRail';
import { track } from '~/utils/analytics';
import { downloadBlob, patternFileName } from '~/utils/download';
import { downloadPatternPdf } from '~/utils/pdfDownload';
import { getMaterial } from '~/utils/materials';
import { SITE, shapePath } from '~/utils/seo';
import {
  exportSummary,
  formatFact,
  materialLabel,
  patternSummary,
} from '~/utils/patternText';
import { getShape, type ShapeSlug } from '~/utils/shapes';
import { toSearch, type Search } from '~/utils/shareUrl';
import { patternSvg } from '~/utils/svgExport';
import { EmbedDialog } from './components/EmbedDialog';
import { ExportBar, type ExportStatus } from './components/ExportBar';
import { Frame } from './components/Frame';
import { GuideSlot } from './components/GuideSlot';
import { Main } from './components/Main';
import { SettingsForm } from '~/organisms/SettingsForm';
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
  // An export's outcome holds for the settings it was made from: change the
  // pattern or the paper and the message goes, as it no longer describes it.
  const [outcome, setOutcome] = useState<{
    status: ExportStatus;
    from: typeof state;
  }>({ status: 'idle', from: state });
  const status = outcome.from === state ? outcome.status : 'idle';
  const setStatus = (next: ExportStatus) =>
    setOutcome({ status: next, from: state });
  const [making, setMaking] = useState(false);
  const [embedding, setEmbedding] = useState(false);
  const material = getMaterial(state.material);
  const label = materialLabel(material, input.thicknessMm);
  const summary = exportSummary(layout, paper);
  const litField = shape.fields.find(field => field.edge === edge);
  const pagePath = path ?? shapePath(slug);
  /** This exact pattern on this page, so a use page's link opens it again. */
  const linkTo = (origin: string) => `${origin}${pagePath}?${toSearch(state)}`;
  const guideRef = useRef<HTMLDivElement>(null);
  const readingGuide = useReached(guideRef);
  const trackDownload = (format: 'pdf' | 'svg') =>
    track('pattern-download', {
      shape: slug,
      format,
      page: pagePath,
      source: 'generator',
      paper: state.paper,
      material: state.material,
      unit: state.unit,
    });

  const onPdf = async () => {
    setMaking(true);
    try {
      await downloadPatternPdf({
        slug,
        layout,
        paper,
        pattern,
        name: title ?? shape.name,
        materialLabel: label,
        unit: state.unit,
        pagePath,
        share: linkTo(SITE.url),
      });
      trackDownload('pdf');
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
      const outcome = await navigator
        .share({ title: `${title ?? shape.name} pattern`, url })
        .then(() => 'shared' as const)
        // Dismissing the sheet is an answer; any other failure falls back.
        .catch((error: unknown) =>
          error instanceof DOMException && error.name === 'AbortError'
            ? ('dismissed' as const)
            : ('failed' as const),
        );
      if (outcome === 'shared') {
        track('pattern-share', {
          shape: slug,
          page: pagePath,
          method: 'share-sheet',
        });
      }
      if (outcome !== 'failed') return;
    }
    try {
      await navigator.clipboard.writeText(url);
      track('pattern-share', {
        shape: slug,
        page: pagePath,
        method: 'clipboard',
      });
      setStatus('copied');
    } catch {
      setStatus('copyFailed');
    }
  };

  const onSvg = () => {
    downloadBlob(
      new Blob([patternSvg(layout, label)], { type: 'image/svg+xml' }),
      patternFileName(slug, 'svg'),
    );
    trackDownload('svg');
    setStatus('svgDone');
  };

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
          onPaper={value => dispatch({ type: 'paper', paper: value })}
          onPdf={onPdf}
          onSvg={onSvg}
          onShare={onShare}
          onEmbed={() => {
            setEmbedding(true);
            track('embed-code-open', { shape: slug, page: pagePath });
          }}
          status={status}
          making={making}
          disabled={stale}
          pinned={!readingGuide}
        />
      </Main>
      {/* Mounted only while open: the snippet needn't follow every keystroke. */}
      {embedding && (
        <EmbedDialog
          open
          onClose={() => setEmbedding(false)}
          slug={slug}
          search={toSearch(state)}
          summary={patternSummary(state, title)}
        />
      )}
    </Frame>
  );
};
