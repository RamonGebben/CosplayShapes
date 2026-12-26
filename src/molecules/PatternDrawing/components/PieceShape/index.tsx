'use client';

import { useMemo } from 'react';
import { useTheme } from 'styled-components';
import { bounds, type Piece } from '~/utils/pattern';
import { bubblePath, type BevelMark, type EdgeMark } from '~/utils/assembly';
import {
  besideSpot,
  labelPlacement,
  screenLabelSpot,
} from '~/utils/patternText';
import { pieceLabel, piecePath, round, toPath } from '~/utils/svgExport';

export interface PieceShapeProps {
  piece: Piece;
  x: number;
  y: number;
  line: number;
  /**
   * The paper layer is the piece's white fill; the lines layer is everything
   * drawn on it. Split so page edges can sit between the two.
   */
  layer: 'paper' | 'lines';
  highlight?: string;
  labelSize?: number;
  materialLabel: string;
  /** The other pieces' boxes, relative to this piece, for a label set beside it. */
  others?: Array<{ minX: number; minY: number; width: number; height: number }>;
  /** Each joining edge's number; edges with the same number go together. */
  marks?: Array<EdgeMark>;
  markSize?: number;
  /** Each bevelled edge's angle, drawn at the join numbers' size. */
  bevels?: Array<BevelMark>;
}

/**
 * Line weights in CSS pixels: the cut line holds its own against the grid,
 * notches outweigh it so they read at a glance, and a lit edge outweighs both.
 */
const CUT_LINE_PX = 1;
const NOTCH_LINE_PX = 2;
const LIT_LINE_PX = 3;

/** A join mark's circle, as a share of its number's size. */
export const MARK_RADIUS = 0.75;

/** How far in a bevel angle's middle sits, as a share of the marks' size. */
export const BEVEL_INSET = 1.1;

/** One piece: its paper, or its cut line, guides, notches, lit edges and label. */
export const PieceShape = ({
  piece,
  x,
  y,
  line,
  layer,
  highlight,
  labelSize,
  materialLabel,
  others = [],
  marks = [],
  markSize,
  bevels = [],
}: PieceShapeProps) => {
  const theme = useTheme();
  const translate = `translate(${round(x)} ${round(y)})`;
  const ink = theme.color('quaternary');
  const guide = theme.color('primary');
  const stroke = {
    vectorEffect: 'non-scaling-stroke' as const,
    strokeWidth: line,
    fill: 'none',
  };
  const label = pieceLabel(piece, materialLabel);
  const longest = Math.max(label.title.length, label.detail.length);
  // A box says where a label fits on a solid piece. A piece with a hole needs
  // a search of its shape, the costly part of a render: only a new piece or
  // zoom moves it, not a highlight or a status change.
  const holed = piece.holes.length > 0;
  const inside = useMemo(
    () =>
      layer === 'lines' && labelSize !== undefined && holed
        ? screenLabelSpot(piece, longest, labelSize)
        : undefined,
    [layer, piece, longest, labelSize, holed],
  );
  if (layer === 'paper')
    return (
      <path
        transform={translate}
        d={piecePath(piece, 'cutLine')}
        fillRule="evenodd"
        style={{ fill: theme.color('background', 'emphasis') }}
      />
    );
  const lit = highlight
    ? piece.edges.filter(edge => edge.keys.includes(highlight))
    : [];
  const box = bounds(piece.outline);
  const placement =
    labelSize === undefined
      ? undefined
      : holed
        ? (inside?.placement ?? 'beside')
        : labelPlacement(box, longest, labelSize);
  const beside =
    placement === 'beside' && labelSize !== undefined
      ? besideSpot(box, longest, labelSize, others)
      : undefined;
  const [lx, ly] = beside
    ? [beside.x, beside.y]
    : inside
      ? [inside.x, inside.y]
      : piece.label;
  return (
    <g transform={translate}>
      <path
        d={piecePath(piece, 'cutLine')}
        style={{ ...stroke, strokeWidth: CUT_LINE_PX, stroke: ink }}
      />
      {piece.stitch && (
        <path
          d={piecePath(piece, 'outline')}
          strokeDasharray="5 4"
          style={{ ...stroke, stroke: guide }}
        />
      )}
      {piece.folds.map((fold, index) => (
        <path
          key={`fold-${index}`}
          d={toPath(fold)}
          strokeDasharray="5 4"
          style={{ ...stroke, stroke: guide }}
        />
      ))}
      {piece.notches.map((mark, index) => (
        <path
          key={`notch-${index}`}
          d={toPath(mark)}
          style={{ ...stroke, strokeWidth: NOTCH_LINE_PX, stroke: ink }}
        />
      ))}
      {lit.map((edge, index) => (
        <path
          key={`lit-${index}`}
          d={toPath(edge.points)}
          strokeLinecap="round"
          style={{
            ...stroke,
            strokeWidth: LIT_LINE_PX,
            stroke: theme.color('secondary'),
          }}
        />
      ))}
      {markSize &&
        marks.map((mark, index) => (
          <g key={`mark-${index}`}>
            <path
              d={bubblePath(mark.at, mark.toward, markSize * MARK_RADIUS)}
              strokeLinejoin="round"
              style={{
                fill: theme.color('background', 'emphasis'),
                stroke: guide,
                strokeWidth: line,
                vectorEffect: 'non-scaling-stroke',
              }}
            />
            <text
              x={mark.at[0]}
              y={mark.at[1]}
              textAnchor="middle"
              dominantBaseline="central"
              style={{ fontSize: markSize, fontWeight: 700, fill: guide }}
            >
              {mark.join}
            </text>
          </g>
        ))}
      {markSize &&
        bevels.map((bevel, index) => (
          <text
            key={`bevel-${index}`}
            x={bevel.at[0]}
            y={bevel.at[1]}
            textAnchor="middle"
            dominantBaseline="central"
            style={{
              fontSize: markSize,
              fontWeight: 700,
              fill: ink,
              paintOrder: 'stroke',
              stroke: theme.color('background', 'emphasis'),
              strokeWidth: markSize * 0.4,
              strokeLinejoin: 'round',
            }}
          >
            {bevel.text}
          </text>
        ))}
      {labelSize && placement && (
        <text
          x={lx}
          y={ly}
          textAnchor={beside?.anchor ?? 'middle'}
          transform={
            placement === 'along' ? `rotate(-90 ${lx} ${ly})` : undefined
          }
          style={{
            fontSize: labelSize,
            fontWeight: 700,
            fill: ink,
            // A paper-coloured halo knocks out fold lines and page edges.
            paintOrder: 'stroke',
            stroke: theme.color('background', 'emphasis'),
            strokeWidth: labelSize * 0.4,
            strokeLinejoin: 'round',
          }}
        >
          {label.title}
          <tspan
            x={lx}
            dy={labelSize * 1.35}
            style={{
              fontSize: labelSize * 0.9,
              fontWeight: 400,
              fill: theme.color('quaternary', 'emphasis'),
            }}
          >
            {label.detail}
          </tspan>
        </text>
      )}
    </g>
  );
};
