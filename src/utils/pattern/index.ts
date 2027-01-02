import {
  getShape,
  isShown,
  resolveOptions,
  type ShapeSlug,
} from '~/utils/shapes';
import { box, prism, pyramid, taperedPrism } from './flat';
import {
  bowedCylinder,
  capsule,
  cone,
  cylinder,
  dome,
  pointedDome,
  sphere,
  truncatedCone,
} from './round';
import { coneHat, curledConeHat } from './coneHat';
import { polyhedronDie } from './polyhedronDie';
import { bipyramid, brilliantCut, crystalPoint, stepCut } from './gems';
import { hatDome } from './hat';
import { HELMET_NOTE, headRadiusOf, isHelmet, openingFact } from './helmet';
import { ellipsoid, paraboloidDish } from './ovalShapes';
import { angledCylinder, curvedHorn, elbow } from './tube';
import type { BuildInput, BuildResult, Pattern } from './types';

export type {
  BuildInput,
  BuildResult,
  FaceMark,
  Fact,
  Hole,
  ModelLine,
  ModelSpec,
  Pattern,
  PatternEdge,
  Piece,
  Point,
  Polyline,
} from './types';
export { bounds, mapPiece, pieceSize } from './geometry';
export {
  dieFrontView,
  isDieFaces,
  type DieFaces,
  type DieFrontView,
} from './polyhedronDie';

const BUILDERS: Record<ShapeSlug, (input: BuildInput) => BuildResult> = {
  cylinder,
  'angled-cylinder': angledCylinder,
  elbow,
  'curved-horn': curvedHorn,
  cone,
  'truncated-cone': truncatedCone,
  'cone-hat': coneHat,
  'curled-cone-hat': curledConeHat,
  'bowed-cylinder': bowedCylinder,
  dome,
  'pointed-dome': pointedDome,
  'hat-dome': hatDome,
  sphere,
  ellipsoid,
  capsule,
  'paraboloid-dish': paraboloidDish,
  box,
  pyramid,
  prism,
  'tapered-prism': taperedPrism,
  bipyramid,
  'brilliant-cut': brilliantCut,
  'crystal-point': crystalPoint,
  'step-cut': stepCut,
  'polyhedron-die': polyhedronDie,
};

/** Five metres: past this a value is far more likely a unit slip than a prop. */
export const MAX_LENGTH_MM = 5000;

const GORED: Array<ShapeSlug> = [
  'dome',
  'pointed-dome',
  'hat-dome',
  'sphere',
  'ellipsoid',
  'capsule',
  'paraboloid-dish',
];

const GORE_NOTE =
  'Gores join edge to edge. Line up the middle notches before gluing towards the tips.';

/** Checks every measurement before any geometry runs. */
const validate = (slug: ShapeSlug, input: BuildInput) => {
  const shape = getShape(slug);
  return shape.fields
    .filter(field => isShown(field, input.options))
    .map(field => {
      const value = input.dims[field.key];
      if (!Number.isFinite(value))
        return {
          field: field.key,
          message: `Enter a number for ${field.label.toLowerCase()}.`,
        };
      if (field.kind === 'count') {
        if (!Number.isInteger(value) || value < field.min || value > field.max)
          return {
            field: field.key,
            message: `Use a whole number from ${field.min} to ${field.max}.`,
          };
        if (field.step && value % field.step !== 0)
          return {
            field: field.key,
            message: `Use a multiple of ${field.step}, such as ${Math.max(field.min, Math.round(value / field.step) * field.step)}.`,
          };
        return undefined;
      }
      if (field.min === undefined ? value <= 0 : value < field.min)
        return {
          field: field.key,
          message:
            field.min === undefined
              ? 'Enter a length greater than 0.'
              : `Enter a length of ${field.min} or more.`,
        };
      if (value > MAX_LENGTH_MM)
        return {
          field: field.key,
          message: 'That is over 5 metres. Check the unit is right.',
        };
      return undefined;
    })
    .find(error => error !== undefined);
};

/** The opening's size and the padding note, for a shape worn as a helmet. */
const withHelmet = (input: BuildInput, pattern: Pattern): Pattern =>
  isHelmet(input)
    ? {
        ...pattern,
        facts: [...pattern.facts, openingFact(headRadiusOf(input))],
        notes: [...pattern.notes, HELMET_NOTE],
      }
    : pattern;

export const buildPattern = (
  slug: ShapeSlug,
  given: BuildInput,
): BuildResult => {
  // An option is in use only while the options above it are on, so a
  // helmet only has an opening to cut once the bottom is closed.
  const input = {
    ...given,
    options: resolveOptions(getShape(slug), given.options),
  };
  const error = validate(slug, input);
  if (error) return { ok: false, ...error };
  const result = BUILDERS[slug](input);
  if (!result.ok) return result;
  const pattern = withHelmet(input, result.pattern);
  return {
    ok: true,
    pattern: GORED.includes(slug)
      ? { ...pattern, notes: [...pattern.notes, GORE_NOTE] }
      : pattern,
  };
};
