'use client';

import dynamic from 'next/dynamic';
import { useCallback, useState } from 'react';
import { Row } from '~/atoms/Row';
import { Display } from '~/atoms/Typography';
import { VisuallyHidden } from '~/atoms/VisuallyHidden';
import { PatternDrawing } from '~/molecules/PatternDrawing';
import { ToggleField } from '~/molecules/ToggleField';
import type { Layout } from '~/utils/layout';
import type { ModelSpec } from '~/utils/pattern';
import type { Unit } from '~/utils/units';
import { Field } from './components/Field';
import { Footer } from './components/Footer';
import { InspectButton } from './components/InspectButton';
import { FlatHeader } from './components/FlatHeader';
import { FlatPane } from './components/FlatPane';
import { Legend } from './components/Legend';
import { ModelSlot } from './components/ModelSlot';
import { StageFrame } from './components/StageFrame';
import { StaleNote } from './components/StaleNote';
import { Summary } from './components/Summary';
import { TitleBlock, longestWord } from './components/TitleBlock';

const ModelView = dynamic(
  () => import('~/organisms/ModelView').then(module => module.ModelView),
  { ssr: false },
);

// It carries three.js too, so it loads only when first opened.
const ModelDialog = dynamic(
  () => import('./components/ModelDialog').then(module => module.ModelDialog),
  { ssr: false },
);

export interface StageProps {
  shapeName: string;
  /** Facts for the title card; each stays on one line. */
  summary: Array<string>;
  model: ModelSpec;
  layout: Layout;
  highlight: string;
  highlightLabel: string;
  unit: Unit;
  materialLabel: string;
  stale: boolean;
}

/**
 * The title card: the finished form on the ultramarine field, its flat
 * pattern on the paper side, one hard diagonal between them.
 */
export const Stage = ({
  shapeName,
  summary,
  model,
  layout,
  highlight,
  highlightLabel,
  unit,
  materialLabel,
  stale,
}: StageProps) => {
  const [showPages, setShowPages] = useState(false);
  const [showMarks, setShowMarks] = useState(false);
  const [webgl, setWebgl] = useState(true);
  const bevelled = layout.placed.some(({ piece }) =>
    piece.edges.some(edge => edge.bevel !== undefined),
  );
  const [inspecting, setInspecting] = useState(false);
  // Kept mounted once opened, so closing runs the dialog's own close() and
  // focus goes back to the button that opened it.
  const [inspected, setInspected] = useState(false);
  const onUnavailable = useCallback(() => setWebgl(false), []);
  const closeInspector = useCallback(() => setInspecting(false), []);
  const guides = layout.placed.some(
    ({ piece }) => piece.stitch || piece.folds.length > 0,
  );
  return (
    <StageFrame aria-label={`${shapeName} pattern preview`}>
      <Field aria-hidden="true" />
      <TitleBlock $longestWord={longestWord(shapeName)}>
        <Display>
          {shapeName}
          {/* The title card shows the name; the page is about its pattern. */}
          <VisuallyHidden> pattern template</VisuallyHidden>
        </Display>
        <Summary>
          {summary.map((fact, index) => (
            <span key={fact}>
              <span>
                {fact}
                {index < summary.length - 1 && ' ·'}
              </span>{' '}
            </span>
          ))}
        </Summary>
      </TitleBlock>
      {webgl && (
        <ModelSlot>
          <ModelView
            model={model}
            highlight={highlight}
            label={`${shapeName}, finished`}
            onUnavailable={onUnavailable}
          />
          <InspectButton
            aria-label={`Inspect the ${shapeName.toLowerCase()} full screen`}
            title="Inspect full screen"
            onClick={() => {
              setInspected(true);
              setInspecting(true);
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" />
            </svg>
          </InspectButton>
        </ModelSlot>
      )}
      {inspected && (
        <ModelDialog
          open={inspecting}
          onClose={closeInspector}
          model={model}
          highlight={highlight}
          shapeName={shapeName}
          onUnavailable={onUnavailable}
        />
      )}
      <FlatHeader>
        <Display as="h2" $size="l">
          Flat pattern
        </Display>
      </FlatHeader>
      <FlatPane $alone={!webgl}>
        {stale && (
          <StaleNote role="status">
            Showing the last pattern that worked. Fix the marked field to update
            it.
          </StaleNote>
        )}
        <PatternDrawing
          layout={layout}
          title={`Flat pattern for the ${shapeName.toLowerCase()}, drawn to scale`}
          highlight={highlight}
          showPages={showPages}
          showMarks={showMarks}
          unit={unit}
          materialLabel={materialLabel}
          detailed
          padding={28}
        />
      </FlatPane>
      <Footer>
        <Legend
          guides={guides}
          pages={showPages}
          bevels={showMarks && bevelled}
          litLabel={highlightLabel}
          unit={unit}
        />
        <Row $wrap $justify="end" $rowGap="xs" $columnGap="base">
          <ToggleField
            label="Show page edges"
            checked={showPages}
            onChange={setShowPages}
          />
          <ToggleField
            label="Show edge markers"
            checked={showMarks}
            onChange={setShowMarks}
          />
        </Row>
      </Footer>
    </StageFrame>
  );
};
