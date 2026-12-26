'use client';

import { BEVEL_INSET, MARK_RADIUS } from './components/PieceShape';
import { TAIL, edgeBevels, edgeMarks } from '~/utils/assembly';
import { useMemo, useRef } from 'react';
import { useTheme } from 'styled-components';
import type { Layout } from '~/utils/layout';
import { insideSpots, screenLabels } from '~/utils/patternText';
import { pieceLabel } from '~/utils/svgExport';
import type { Unit } from '~/utils/units';
import { PieceShape } from './components/PieceShape';
import { Surface } from './components/Surface';
import { Svg } from './components/Svg';
import { useFittedView } from './hooks/useFittedView';
import { useHairline } from './hooks/useHairline';

export interface PatternDrawingProps {
  layout: Layout;
  /** What the drawing shows, for screen readers. */
  title: string;
  /** The measurement whose edges are lit. */
  highlight?: string;
  showPages?: boolean;
  /**
   * Number each joining edge, so matching numbers show what goes together,
   * and print each bevelled edge's angle.
   */
  showMarks?: boolean;
  unit?: Unit;
  materialLabel?: string;
  /**
   * The working view: fitted to its box, with a true-scale grid behind the
   * pieces, piece labels and page edges. Off for thumbnails.
   */
  detailed?: boolean;
  /** Space around the pieces, in px. */
  padding?: number;
}

const GRID_MM: Record<Unit, number> = { cm: 10, in: 25.4 };

const gridPath = (
  view: { x: number; y: number; width: number; height: number },
  spacing: number,
) => {
  const first = (start: number) => Math.ceil(start / spacing) * spacing;
  const xs = Array.from(
    { length: Math.ceil(view.width / spacing) + 1 },
    (_, index) => first(view.x) + index * spacing,
  );
  const ys = Array.from(
    { length: Math.ceil(view.height / spacing) + 1 },
    (_, index) => first(view.y) + index * spacing,
  );
  return [
    ...xs.map(x => `M${x} ${view.y}V${view.y + view.height}`),
    ...ys.map(y => `M${view.x} ${y}H${view.x + view.width}`),
  ].join('');
};

/** The laid-out pattern, drawn from its real geometry in millimetres. */
export const PatternDrawing = ({
  layout,
  title,
  highlight,
  showPages = false,
  showMarks = false,
  unit = 'cm',
  materialLabel = '',
  detailed = false,
  padding = 24,
}: PatternDrawingProps) => {
  const theme = useTheme();
  const surface = useRef<HTMLDivElement>(null);
  const hairline = useHairline();
  const fitted = useFittedView(surface, layout, padding);
  const margin = Math.max(layout.width, layout.height) * 0.06;
  const view =
    detailed && fitted
      ? fitted
      : {
          scale: 0,
          x: -margin,
          y: -margin,
          width: layout.width + margin * 2,
          height: layout.height + margin * 2,
        };
  const showDetail = detailed && fitted !== undefined;
  const labelSize = showDetail ? 13 / view.scale : undefined;
  // Join numbers read at 10 px however far the stage is zoomed.
  const markSize = showDetail && showMarks ? 10 / view.scale : undefined;
  // Far enough in that a join bubble's tail stops just short of its edge.
  const markInset =
    markSize === undefined
      ? 0
      : markSize * MARK_RADIUS * (1 + TAIL) + 1.5 / view.scale;
  // Each piece's label text and, for a piece with a hole, where it fits on
  // it: the costly search, redone for new pieces, text or zoom only.
  const entries = useMemo(
    () =>
      layout.placed.map(({ piece, x, y }) => {
        const { title, detail } = pieceLabel(piece, materialLabel);
        return { piece, x, y, longest: Math.max(title.length, detail.length) };
      }),
    [layout, materialLabel],
  );
  const inside = useMemo(
    () => (labelSize === undefined ? [] : insideSpots(entries, labelSize)),
    [entries, labelSize],
  );
  // Then the labels set beside pieces, which also keep to the view; cheap,
  // so a resize that only moves the view redoes just this.
  const labels = useMemo(
    () =>
      labelSize === undefined
        ? []
        : screenLabels(
            entries,
            labelSize,
            {
              minX: view.x,
              minY: view.y,
              width: view.width,
              height: view.height,
            },
            inside,
          ),
    // The view's own numbers, not the object, which is new every render.
    [entries, inside, labelSize, view.x, view.y, view.width, view.height],
  );
  return (
    <Surface ref={surface}>
      <Svg
        role="img"
        aria-label={title}
        viewBox={[view.x, view.y, view.width, view.height]
          .map(value => Math.round(value * 1000) / 1000)
          .join(' ')}
        preserveAspectRatio="xMidYMid meet"
      >
        {showDetail && (
          <path
            d={gridPath(view, GRID_MM[unit])}
            style={{
              fill: 'none',
              stroke: theme.color('formBackground', 'emphasis'),
              strokeWidth: hairline,
              vectorEffect: 'non-scaling-stroke',
            }}
          />
        )}
        {layout.placed.map(({ piece, x, y }) => (
          <PieceShape
            key={`paper-${piece.id}`}
            layer="paper"
            piece={piece}
            x={x}
            y={y}
            line={hairline}
            materialLabel={materialLabel}
          />
        ))}
        {showDetail &&
          showPages &&
          layout.tiles.map(tile => (
            <g key={tile.name}>
              <rect
                x={tile.column * layout.tileWidth}
                y={tile.row * layout.tileHeight}
                width={layout.tileWidth}
                height={layout.tileHeight}
                strokeDasharray="1 5"
                strokeLinecap="round"
                style={{
                  fill: 'none',
                  stroke: theme.color('quaternary', 'emphasis'),
                  strokeWidth: hairline * 2,
                  vectorEffect: 'non-scaling-stroke',
                }}
              />
              <text
                // Bottom-right: packing fills pages from the top-left, so
                // this corner is the one least likely to sit on a piece.
                // Clamped so a tile running past the stage keeps its label.
                x={
                  Math.min(
                    (tile.column + 1) * layout.tileWidth,
                    view.x + view.width,
                  ) -
                  6 / view.scale
                }
                y={(tile.row + 1) * layout.tileHeight - 8 / view.scale}
                textAnchor="end"
                style={{
                  fontSize: 12 / view.scale,
                  fontWeight: 700,
                  fill: theme.color('quaternary', 'emphasis'),
                }}
              >
                Page {tile.name}
              </text>
            </g>
          ))}
        {layout.placed.map(({ piece, x, y }, index) => (
          <PieceShape
            key={`lines-${piece.id}`}
            layer="lines"
            piece={piece}
            x={x}
            y={y}
            line={hairline}
            highlight={highlight}
            labelSize={labelSize}
            label={labels[index]}
            marks={
              markSize === undefined
                ? []
                : // Far enough in that the bubble's tail stops just short.
                  edgeMarks(piece, markInset)
            }
            markSize={markSize}
            bevels={
              markSize === undefined
                ? []
                : edgeBevels(
                    piece,
                    markSize * BEVEL_INSET + 1.5 / view.scale,
                    // A join bubble and half an angle's width, side by side.
                    markSize * 2.2,
                    markInset,
                  )
            }
            materialLabel={materialLabel}
          />
        ))}
      </Svg>
    </Surface>
  );
};
