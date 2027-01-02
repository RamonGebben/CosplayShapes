import {
  dishBody,
  ellipsoidBody,
  ellipsoidEquator,
  ovalPattern,
  type SeamAt,
} from './oval';
import { headRadiusOf, isHelmet } from './helmet';
import type { BuildInput, BuildResult } from './types';

/** The head opening's radius, when the shape is worn as a helmet. */
const holeOf = (input: BuildInput) =>
  isHelmet(input) ? { hole: headRadiusOf(input) } : {};

const seamAt = (input: BuildInput): SeamAt =>
  input.choices?.seamAt === 'gore' ? 'gore' : 'seam';

const TOO_THICK = {
  ok: false,
  field: 'thickness',
  message:
    'The material is too thick for a shape this small. Use thinner material or turn off Compensate for thickness.',
} as const;

/** Closer than this to the full height counts as not cut at all. */
const WHOLE_MM = 0.01;

export const ellipsoid = (input: BuildInput): BuildResult => {
  const { width, depth, height, gores } = input.dims;
  const thickness = input.thicknessMm;
  const open = Boolean(input.options.open);
  const cut = open ? input.dims.cut : height;
  if (cut > height + WHOLE_MM)
    return {
      ok: false,
      field: 'cut',
      message:
        'That keeps more than the whole height. For a whole ellipsoid, turn off Cut it open.',
    };
  if (thickness >= Math.min(width, depth, height) / 2) return TOO_THICK;
  if (cut <= thickness)
    return {
      ok: false,
      field: 'cut',
      message: 'Keep more than the thickness of the material.',
    };
  const whole = cut >= height - WHOLE_MM;
  const at = ellipsoidBody(width, depth, height, whole ? height : cut);
  const equator = ellipsoidEquator(height, whole ? height : cut);
  return ovalPattern(input, {
    outside: at(0),
    middle: at(thickness / 2),
    inside: at(thickness),
    gores,
    seamAt: seamAt(input),
    poleAtTop: true,
    // Cut above its widest slice, the rim is the widest part left.
    rimKeys: whole
      ? undefined
      : equator === undefined
        ? ['cut', 'width', 'depth']
        : ['cut'],
    cap: !whole && Boolean(input.options.ends),
    ...holeOf(input),
    across:
      equator === undefined
        ? undefined
        : { t: equator, keys: ['width', 'depth'] },
    facts: (widest, length) => [
      { label: 'Gore length', lengths: [length] },
      { label: 'Widest gore', lengths: [widest] },
      { label: 'Outside size', lengths: [width, depth, whole ? height : cut] },
    ],
  });
};

export const paraboloidDish = (input: BuildInput): BuildResult => {
  const { width, depth, height, gores } = input.dims;
  const thickness = input.thicknessMm;
  if (thickness >= Math.min(width / 2, depth / 2, height)) return TOO_THICK;
  const at = dishBody(width, depth, height);
  return ovalPattern(input, {
    outside: at(0),
    middle: at(thickness / 2),
    inside: at(thickness),
    gores,
    seamAt: seamAt(input),
    // Worn as a helmet, it's turned over to sit on the head, rim down.
    poleAtTop: isHelmet(input) && Boolean(input.options.ends),
    rimKeys: ['width', 'depth'],
    cap: Boolean(input.options.ends),
    ...holeOf(input),
    facts: (widest, length) => [
      { label: 'Gore length', lengths: [length] },
      { label: 'Widest gore', lengths: [widest] },
      { label: 'Outside size', lengths: [width, depth, height] },
    ],
  });
};
