import { TAU, radiusOf } from './geometry';
import type { BuildInput, BuildResult, Fact } from './types';

/** Narrower than this, a ring round an opening is too thin to cut or hold its shape. */
export const MIN_RING_MM = 10;

/** Whether the shape is worn as a helmet, with an opening for the head. */
export const isHelmet = (input: BuildInput) => Boolean(input.options.helmet);

/**
 * The head opening's radius. It measures the inside, against the head, so
 * it is the head plus the room for padding.
 */
export const headRadiusOf = (input: BuildInput) =>
  radiusOf(input.dims.head + input.dims.ease);

/** Whether an opening this wide leaves a usable rim inside `room`. */
export const openingFits = (headRadius: number, room: number) =>
  room - headRadius >= MIN_RING_MM;

/** The opening doesn't fit in the shape: `what` names the shape or its part. */
export const openingTooWide = (what: string): BuildResult => ({
  ok: false,
  field: 'head',
  message: `The head opening is as wide as the ${what}. Make the ${what} bigger or the head circumference smaller.`,
});

export const openingFact = (headRadius: number): Fact => ({
  label: 'Head opening',
  lengths: [TAU * headRadius],
});

export const HELMET_NOTE =
  'Pad the inside so it sits steady on your head, then cut or fit your own holes to see through.';
