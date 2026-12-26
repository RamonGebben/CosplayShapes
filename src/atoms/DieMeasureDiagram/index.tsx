'use client';

import styled from 'styled-components';
import { dieFrontView, type DieFaces } from '~/utils/pattern';

/** Where the table runs, and how tall the die is drawn on it. */
const TABLE_Y = 172;
const DIE_HEIGHT = 118;
const DIE_X = 104;
/** How far right of the die the across arrow runs. */
const ARROW_GAP = 18;

// Trig lands an ulp apart in different JS engines, which would fail hydration.
const round = (value: number) => Math.round(value * 100) / 100;

/** A filled arrowhead with its tip at (x, y), pointing up or down. */
const arrowhead = (x: number, y: number, pointing: 'up' | 'down', size = 7) => {
  const back = pointing === 'up' ? y + size : y - size;
  return `${x},${y} ${x - size / 2},${back} ${x + size / 2},${back}`;
};

const Svg = styled.svg`
  display: block;
  width: 100%;
  max-width: 272px;
  height: auto;
  margin-inline: auto;
  font-size: 13px;
  font-weight: ${({ theme }) => theme.fontWeight('bold')};

  .die {
    fill: ${({ theme }) => theme.color('primary', 'emphasis')};
    stroke: ${({ theme }) => theme.color('quaternary')};
    stroke-width: 1.5;
    stroke-linejoin: round;
  }

  .facet {
    stroke: ${({ theme }) => theme.color('quaternary')};
    stroke-width: 1;
  }

  .table {
    stroke: ${({ theme }) => theme.color('quaternary')};
    stroke-width: 2;
  }

  .edge {
    stroke: ${({ theme }) => theme.color('secondary')};
    stroke-width: 4;
    stroke-linecap: round;
  }

  .across {
    stroke: ${({ theme }) => theme.color('primary')};
    stroke-width: 2;
  }

  .guide {
    stroke: ${({ theme }) => theme.color('primary')};
    stroke-width: 1;
    stroke-dasharray: 3 3;
  }

  .edge-ink {
    fill: ${({ theme }) => theme.color('secondary', 'emphasis')};
  }

  .across-ink {
    fill: ${({ theme }) => theme.color('primary')};
  }
`;

export interface DieMeasureDiagramProps {
  faces: DieFaces;
  titleId: string;
}

/**
 * A die standing on a face, seen from the front: across faces drawn from
 * the table up to the top face, and one edge of the top face lit.
 */
export const DieMeasureDiagram = ({
  faces,
  titleId,
}: DieMeasureDiagramProps) => {
  const view = dieFrontView(faces);
  const scale = DIE_HEIGHT / view.height;
  const point = ([x, y]: readonly [number, number]) =>
    [round(DIE_X + x * scale), round(TABLE_Y - y * scale)] as const;
  const top = TABLE_Y - DIE_HEIGHT;
  const right = round(DIE_X + (view.width / 2) * scale);
  const arrowX = right + ARROW_GAP;
  const [edgeStart, edgeEnd] = view.frontEdge.map(point);
  return (
    <Svg viewBox="0 0 272 190" role="img" aria-labelledby={titleId}>
      <title id={titleId}>
        {`A ${faces}-sided die standing on one face on a table, seen from the front. Across faces is drawn from the table straight up to the flat face on top, and the edge is one side of that top face.`}
      </title>
      <line className="table" x1={12} y1={TABLE_Y} x2={260} y2={TABLE_Y} />
      <polygon
        className="die"
        points={view.outline.map(corner => point(corner).join(',')).join(' ')}
      />
      <g className="facet">
        {view.edges.map((edge, index) => {
          const [[x1, y1], [x2, y2]] = edge.map(point);
          return <line key={index} x1={x1} y1={y1} x2={x2} y2={y2} />;
        })}
      </g>
      <line
        className="edge"
        x1={edgeStart[0]}
        y1={edgeStart[1]}
        x2={edgeEnd[0]}
        y2={edgeEnd[1]}
      />
      <text
        className="edge-ink"
        x={round((edgeStart[0] + edgeEnd[0]) / 2)}
        y={top - 10}
        textAnchor="middle"
      >
        Edge
      </text>
      <line
        className="guide"
        x1={edgeEnd[0]}
        y1={top}
        x2={arrowX + 6}
        y2={top}
      />
      <line
        className="across"
        x1={arrowX}
        y1={top + 7}
        x2={arrowX}
        y2={TABLE_Y - 7}
      />
      <polygon className="across-ink" points={arrowhead(arrowX, top, 'up')} />
      <polygon
        className="across-ink"
        points={arrowhead(arrowX, TABLE_Y, 'down')}
      />
      <text
        className="across-ink"
        x={arrowX + 9}
        y={round((top + TABLE_Y) / 2 + 4)}
      >
        Across
      </text>
    </Svg>
  );
};
