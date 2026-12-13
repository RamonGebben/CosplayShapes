import { SUMMARY_MAX } from '~/utils/embedProtocol';
import { toBuildInput, type GeneratorState } from '~/utils/generatorState';
import type { Layout, Paper } from '~/utils/layout';
import { getMaterial, type Material } from '~/utils/materials';
import { spotFinder } from '~/utils/labelSpot';
import type { Fact, Piece } from '~/utils/pattern';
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

interface Box {
  minX: number;
  minY: number;
  width: number;
  height: number;
}

export interface BesideSpot {
  x: number;
  y: number;
  anchor: 'start' | 'middle' | 'end';
}

const overlaps = (a: Box, b: Box) =>
  a.minX < b.minX + b.width &&
  b.minX < a.minX + a.width &&
  a.minY < b.minY + b.height &&
  b.minY < a.minY + a.height;

/**
 * Where a label set beside a piece goes: to its right, else its left, below
 * or above, whichever first keeps clear of the other pieces. The point is the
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
  const right = piece.minX + piece.width;
  const bottom = piece.minY + piece.height;
  const middleX = piece.minX + piece.width / 2;
  const middleY = piece.minY + piece.height / 2;
  const spots: Array<{ spot: BesideSpot; box: Box }> = [
    {
      spot: { x: right + fontSize, y: middleY, anchor: 'start' },
      box: {
        minX: right + fontSize,
        minY: middleY - ascent,
        width,
        height: depth,
      },
    },
    {
      spot: { x: piece.minX - fontSize, y: middleY, anchor: 'end' },
      box: {
        minX: piece.minX - fontSize - width,
        minY: middleY - ascent,
        width,
        height: depth,
      },
    },
    {
      spot: { x: middleX, y: bottom + fontSize + ascent, anchor: 'middle' },
      box: {
        minX: middleX - width / 2,
        minY: bottom + fontSize,
        width,
        height: depth,
      },
    },
    {
      spot: {
        x: middleX,
        y: piece.minY - fontSize - depth + ascent,
        anchor: 'middle',
      },
      box: {
        minX: middleX - width / 2,
        minY: piece.minY - fontSize - depth,
        width,
        height: depth,
      },
    },
  ];
  const clear = spots.find(
    ({ box }) => !others.some(other => overlaps(box, other)),
  );
  return (clear ?? spots[0]).spot;
};
