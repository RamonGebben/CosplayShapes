import { SUMMARY_MAX } from '~/utils/embedProtocol';
import { toBuildInput, type GeneratorState } from '~/utils/generatorState';
import type { Layout, Paper } from '~/utils/layout';
import { getMaterial, type Material } from '~/utils/materials';
import { spotFinder } from '~/utils/labelSpot';
import { bounds, type Fact, type Piece } from '~/utils/pattern';
import { getShape, isShown } from '~/utils/shapes';
import {
  formatLength,
  PLACES,
  parseInput,
  roundTo,
  toUnit,
  type Unit,
} from '~/utils/units';

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

/** How much printing the export takes, for the export bar. */
export const exportSummary = (layout: Layout, paper: Paper) => ({
  pieces: plural(layout.placed.length, 'piece', 'pieces'),
  pages: plural(
    layout.tiles.length,
    `${paper.name} page`,
    `${paper.name} pages`,
  ),
});

/** The material as pieces are labelled with it: "EVA 6 mm". */
export const materialLabel = (material: Material, thicknessMm: number) =>
  thicknessMm > 0
    ? `${material.short} ${roundTo(thicknessMm, 1)} mm`
    : material.short;

/**
 * One line naming a pattern for people who can't see it: "Cone · 22 × 15 cm
 * · EVA 6 mm". The shown lengths in the maker's unit, then the material.
 * Embed hosts use it for titles, alt text and offline fallbacks.
 */
export const patternSummary = (
  state: GeneratorState,
  name = getShape(state.slug).name,
) => {
  const { input } = toBuildInput(state);
  const sizes = getShape(state.slug)
    .fields.filter(
      field => field.kind === 'length' && isShown(field, state.options),
    )
    .map(field => input.dims[field.key])
    .filter(Number.isFinite)
    .map(mm => String(roundTo(toUnit(mm, state.unit), PLACES[state.unit])));
  const material = materialLabel(
    getMaterial(state.material),
    parseInput(state.thickness) ?? 0,
  );
  const line = [
    name,
    ...(sizes.length > 0 ? [`${sizes.join(' × ')} ${state.unit}`] : []),
    material,
  ].join(' · ');
  return line.length <= SUMMARY_MAX
    ? line
    : `${line.slice(0, SUMMARY_MAX - 1)}…`;
};

export const formatFact = (fact: Fact, unit: Unit) => {
  if (fact.degrees !== undefined) return `${fact.degrees.toFixed(1)}°`;
  return (fact.lengths ?? [])
    .map(length => formatLength(length, unit))
    .join('\u00a0×\u00a0');
};

export type LabelPlacement = 'across' | 'along' | 'beside';

/** Bold label glyphs average about 0.56 of the font size across. */
const GLYPH_EM = 0.56;

/** The box a two-line label fills on screen, at this font size. */
export const labelBox = (longestLine: number, fontSize: number) => ({
  width: longestLine * fontSize * GLYPH_EM,
  height: fontSize * 2.6,
});

/**
 * Where a piece's two-line label goes, judged from its box: across the piece
 * when it fits, turned along a tall narrow piece's length when that fits,
 * otherwise beside it. The name and cut count are never dropped.
 */
export const labelPlacement = (
  piece: { width: number; height: number },
  longestLine: number,
  fontSize: number,
): LabelPlacement => {
  const { width: length, height: depth } = labelBox(longestLine, fontSize);
  if (length < piece.width * 0.9 && depth < piece.height * 0.9) return 'across';
  if (length < piece.height * 0.9 && depth < piece.width * 0.9) return 'along';
  return 'beside';
};

/**
 * Where a piece's two-line label sits wholly on the piece, clear of its
 * edges and holes: across it when there is room, else turned along it. The
 * point is the title's baseline; undefined means it goes beside the piece.
 * For pieces with holes, whose box says nothing about where the label fits.
 */
export const screenLabelSpot = (
  piece: Piece,
  longestLine: number,
  fontSize: number,
): { x: number; y: number; placement: 'across' | 'along' } | undefined => {
  const find = spotFinder(
    piece.outline,
    piece.holes.map(hole => hole.outline),
  );
  const { width, height } = labelBox(longestLine, fontSize);
  // The box is two lines deep; the title's baseline sits in its first half.
  const lean = height / 2 - fontSize * 0.9;
  const across = find({ width, height });
  if (across) return { x: across[0], y: across[1] - lean, placement: 'across' };
  const along = find({ width: height, height: width });
  if (along) return { x: along[0] - lean, y: along[1], placement: 'along' };
  return undefined;
};

export interface Box {
  minX: number;
  minY: number;
  width: number;
  height: number;
}

export interface BesideSpot {
  x: number;
  y: number;
  anchor: 'start' | 'middle' | 'end';
  /** The space the label takes up, to keep later labels clear of it. */
  box: Box;
}

const overlapArea = (a: Box, b: Box) =>
  Math.max(
    0,
    Math.min(a.minX + a.width, b.minX + b.width) - Math.max(a.minX, b.minX),
  ) *
  Math.max(
    0,
    Math.min(a.minY + a.height, b.minY + b.height) - Math.max(a.minY, b.minY),
  );

/**
 * The first candidate whose box touches none of the obstacles, or when
 * every one does, the one that covers the least of them.
 */
export const leastCrowded = <T extends { box: Box }>(
  candidates: Array<T>,
  obstacles: Array<Box>,
): T => {
  const scored = candidates.map(candidate => ({
    candidate,
    covered: obstacles.reduce(
      (sum, obstacle) => sum + overlapArea(candidate.box, obstacle),
      0,
    ),
  }));
  const clear = scored.find(({ covered }) => covered === 0);
  return (
    clear ??
    scored.reduce((best, next) => (next.covered < best.covered ? next : best))
  ).candidate;
};

/**
 * Where a label set beside a piece goes: to its right, else its left, below
 * or above, then tucked against one of its corners, whichever first keeps
 * clear of the other pieces and of labels already placed. The point is the
 * first line's baseline, in the same frame as the boxes.
 */
export const besideSpot = (
  piece: Box,
  longestLine: number,
  fontSize: number,
  others: Array<Box>,
): BesideSpot => {
  const { width, height: depth } = labelBox(longestLine, fontSize);
  // The baseline sits a little under the top of the two lines.
  const ascent = fontSize * 0.9;
  const gap = fontSize;
  const right = piece.minX + piece.width;
  const bottom = piece.minY + piece.height;
  const middleX = piece.minX + piece.width / 2;
  const middleY = piece.minY + piece.height / 2;
  // A label box by its top-left corner and how its text hangs from there.
  const at = (
    minX: number,
    minY: number,
    anchor: BesideSpot['anchor'],
  ): BesideSpot => ({
    x:
      anchor === 'start'
        ? minX
        : anchor === 'end'
          ? minX + width
          : minX + width / 2,
    y: minY + ascent,
    anchor,
    box: { minX, minY, width, height: depth },
  });
  const besideRight = right + gap;
  const besideLeft = piece.minX - gap - width;
  const under = bottom + gap;
  const over = piece.minY - gap - depth;
  return leastCrowded(
    [
      at(besideRight, middleY - ascent, 'start'),
      at(besideLeft, middleY - ascent, 'end'),
      at(middleX - width / 2, under, 'middle'),
      at(middleX - width / 2, over, 'middle'),
      at(besideRight, piece.minY, 'start'),
      at(besideRight, bottom - depth, 'start'),
      at(besideLeft, piece.minY, 'end'),
      at(besideLeft, bottom - depth, 'end'),
      at(piece.minX, under, 'start'),
      at(right - width, under, 'end'),
      at(piece.minX, over, 'start'),
      at(right - width, over, 'end'),
    ],
    others,
  );
};

/** Where one piece's label is drawn on screen, in the piece's own frame. */
export interface ScreenLabel {
  x: number;
  y: number;
  placement: LabelPlacement;
  anchor: BesideSpot['anchor'];
}

/** Far enough to cover anything off the edge of a view. */
const BEYOND = 1e6;

/** Four boxes covering everything outside a view, for labels to avoid. */
export const outside = (view: Box): Array<Box> => [
  {
    minX: -BEYOND,
    minY: -BEYOND,
    width: 2 * BEYOND,
    height: BEYOND + view.minY,
  },
  {
    minX: -BEYOND,
    minY: view.minY + view.height,
    width: 2 * BEYOND,
    height: BEYOND,
  },
  {
    minX: -BEYOND,
    minY: -BEYOND,
    width: BEYOND + view.minX,
    height: 2 * BEYOND,
  },
  {
    minX: view.minX + view.width,
    minY: -BEYOND,
    width: BEYOND,
    height: 2 * BEYOND,
  },
];

/**
 * Every placed piece's label at once: on the piece where it fits, else
 * beside it, each beside label kept clear of every piece, of the labels
 * set before it and, given the view, of the edges of what's on screen.
 * `longest` is the longer of the piece's two label lines.
 */
export const screenLabels = (
  placed: Array<{ piece: Piece; x: number; y: number; longest: number }>,
  fontSize: number,
  view?: Box,
): Array<ScreenLabel> => {
  const offView = view ? outside(view) : [];
  const cutBoxes = placed.map(({ piece, x, y }) => {
    const box = bounds(piece.cutLine);
    return { ...box, minX: box.minX + x, minY: box.minY + y };
  });
  return placed.reduce<{ labels: Array<ScreenLabel>; taken: Array<Box> }>(
    ({ labels, taken }, { piece, x, y, longest }, index) => {
      const outline = bounds(piece.outline);
      // Only a piece with a hole needs its shape searched: the costly part.
      const inside =
        piece.holes.length > 0
          ? screenLabelSpot(piece, longest, fontSize)
          : undefined;
      const placement =
        piece.holes.length > 0
          ? (inside?.placement ?? 'beside')
          : labelPlacement(outline, longest, fontSize);
      if (placement !== 'beside') {
        const [lx, ly] = inside ? [inside.x, inside.y] : piece.label;
        return {
          labels: [...labels, { x: lx, y: ly, placement, anchor: 'middle' }],
          taken,
        };
      }
      const spot = besideSpot(
        { ...outline, minX: outline.minX + x, minY: outline.minY + y },
        longest,
        fontSize,
        [
          ...cutBoxes.filter((_, other) => other !== index),
          ...taken,
          ...offView,
        ],
      );
      return {
        labels: [
          ...labels,
          { x: spot.x - x, y: spot.y - y, placement, anchor: spot.anchor },
        ],
        taken: [...taken, spot.box],
      };
    },
    { labels: [], taken: [] },
  ).labels;
};
