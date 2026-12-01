import { getMaterial } from '~/utils/materials';
import { buildPattern } from '~/utils/pattern';
import {
  getExampleChoices,
  getExampleDims,
  getExampleOptions,
  getShape,
  resolveDims,
  type ShapeSlug,
} from '~/utils/shapes';

/** The example pattern a shape's tile shows, in EVA foam. */
export const buildExample = (slug: ShapeSlug) => {
  const shape = getShape(slug);
  const options = getExampleOptions(shape);
  const result = buildPattern(slug, {
    dims: resolveDims(shape, getExampleDims(shape), options),
    options,
    choices: getExampleChoices(shape),
    material: getMaterial('eva'),
    thicknessMm: 0,
    seamMm: 0,
  });
  if (!result.ok) throw new Error(`Example for ${slug}: ${result.message}`);
  return result.pattern;
};
