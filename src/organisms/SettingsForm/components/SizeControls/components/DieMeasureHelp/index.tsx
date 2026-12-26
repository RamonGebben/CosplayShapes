'use client';

import { useId } from 'react';
import { DieMeasureDiagram } from '~/atoms/DieMeasureDiagram';
import { Terms } from '~/atoms/Terms';
import { Caption } from '~/atoms/Typography';
import { Toggletip } from '~/molecules/Toggletip';
import type { DieFaces } from '~/utils/pattern';

export interface DieMeasureHelpProps {
  faces: DieFaces;
}

/** Explains measuring a die across its faces or along an edge, with the diagram. */
export const DieMeasureHelp = ({ faces }: DieMeasureHelpProps) => {
  const titleId = useId();
  return (
    <Toggletip
      label="How to measure"
      lead={
        <Caption>
          Measure across faces or along an edge, then pick which.
        </Caption>
      }
    >
      <DieMeasureDiagram faces={faces} titleId={titleId} />
      <Terms>
        <dt>Across</dt>
        <dd>
          From the table straight up to the flat top, with the die standing on a
          face. It’s how tall the die stands.
        </dd>
        <dt>Edge</dt>
        <dd>
          One side of a face, from corner to corner.
          {faces === '10' &&
            ' On a D10, a long side: it’s as long as across faces.'}
        </dd>
        <dt>Tip</dt>
        <dd>
          To copy a die you have, stand it between two books and measure the gap
          between them.
        </dd>
      </Terms>
    </Toggletip>
  );
};
