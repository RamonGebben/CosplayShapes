'use client';

import { useTheme } from 'styled-components';
import { bounds, type Piece } from '~/utils/pattern';
import { bubblePath, type EdgeMark } from '~/utils/assembly';
import { spotFinder } from '~/utils/labelSpot';
import { GLYPH_EM, besideSpot, labelPlacement } from '~/utils/patternText';
import {
  cutPath,
  outlinePath,
  pieceLabel,
  round,
  toPath,
} from '~/utils/svgExport';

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

/**
 * Where a label sits clear of a piece's edges and holes, as its title's
 * baseline. The piece's own label point can land on a ring's edge once the
 * layout turns it.
 */
const clearSpot = (
  piece: Piece,
  label: { title: string; detail: string },
  size: number,
) => {
  const longest = Math.max(label.title.length, label.detail.length);
  const spot = spotFinder(
    piece.outline,
    (piece.holes ?? []).map(hole => hole.outline),
  )({ width: longest * size * GLYPH_EM, height: size * 2.6 });
  // The box is two lines deep; the title's baseline sits in its upper half.
  return spot && ([spot[0], spot[1] - size * 0.4] as const);
};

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
  if (layer === 'paper')
    return (
      <path
        transform={translate}
        d={cutPath(piece)}
        fillRule="evenodd"
        style={{ fill: theme.color('background', 'emphasis') }}
      />
    );
  const lit = highlight
    ? piece.edges.filter(edge => edge.keys.includes(highlight))
    : [];
  const label = pieceLabel(piece, materialLabel);
  const box = bounds(piece.outline);
  const boxPlacement =
    labelSize === undefined
      ? undefined
      : labelPlacement(
          box,
          Math.max(label.title.length, label.detail.length),
          labelSize,
        );
  // A piece with a hole fits its label across only where the ring is wide
  // enough; otherwise the label goes beside it like a slim piece's.
  const cleared =
    boxPlacement === 'across' && labelSize !== undefined && piece.holes
      ? clearSpot(piece, label, labelSize)
      : undefined;
  const placement =
    boxPlacement === 'across' && piece.holes && !cleared
      ? 'beside'
      : boxPlacement;
  const beside =
    placement === 'beside' && labelSize !== undefined
      ? besideSpot(
          box,
          Math.max(label.title.length, label.detail.length),
          labelSize,
          others,
        )
      : undefined;
  const [lx, ly] = beside ? [beside.x, beside.y] : (cleared ?? piece.label);
  return (
    <g transform={translate}>
      <path
        d={cutPath(piece)}
        style={{ ...stroke, strokeWidth: CUT_LINE_PX, stroke: ink }}
      />
      {piece.stitch && (
        <path
          d={outlinePath(piece)}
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
