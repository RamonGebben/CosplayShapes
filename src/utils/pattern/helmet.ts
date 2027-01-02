import { TAU, circle, radiusOf, shift } from './geometry';
import type {
  BuildInput,
  BuildResult,
  Fact,
  PatternEdge,
  Polyline,
} from './types';

/** Narrower than this, a ring round an opening is too thin to cut or hold its shape. */
export const MIN_RING_MM = 10;

/**
 * Whether the shape is worn as a helmet, with an opening for the head.
 * Options come resolved, so this is only on while the bottom is closed.
 */
export const isHelmet = (input: BuildInput) => Boolean(input.options.helmet);

/**
 * The head opening's radius. It measures the inside, against the head, so
 * it is the head plus the room for padding.
 */
export const headRadiusOf = (input: BuildInput) =>
  radiusOf(input.dims.head + input.dims.ease);

/**
 * The head opening of a shape worn as a helmet: its radius, or an error
 * when the bottom, `room` from its middle to its nearest edge, is too small
 * for it. Nothing when the shape isn't worn.
 */
export const headOpening = (
  input: BuildInput,
  room: number,
): { hole?: number; error?: BuildResult } => {
  if (!isHelmet(input)) return {};
  const hole = headRadiusOf(input);
  return room - hole >= MIN_RING_MM
    ? { hole }
    : {
        error: {
          ok: false,
          field: 'head',
          message:
            'The head opening is as wide as the bottom. Make the shape bigger or the head circumference smaller.',
        },
      };
};

/**
 * A head opening cut out of a piece, centred on `at`, with its edge left
 * free: spread into `makePiece`'s input. Nothing without an opening.
 */
export const openingCut = (
  hole: number | undefined,
  at: readonly [number, number] = [0, 0],
): { holes: Array<Polyline>; edges: Array<PatternEdge> } => {
  if (hole === undefined) return { holes: [], edges: [] };
  const loop = shift(circle(hole), at[0], at[1]);
  return {
    holes: [loop],
    edges: [{ keys: ['head'], points: [...loop, loop[0]] }],
  };
};

export const openingFact = (headRadius: number): Fact => ({
  label: 'Head opening',
  lengths: [TAU * headRadius],
});

export const HELMET_NOTE =
  'Pad the inside so it sits steady on your head, then cut or fit your own holes to see through.';
