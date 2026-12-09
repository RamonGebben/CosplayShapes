import { useMemo, useState } from 'react';
import {
  buildState,
  type FieldErrors,
  type GeneratorState,
} from '~/utils/generatorState';
import { PAPERS, layoutPattern } from '~/utils/layout';
import type { Pattern } from '~/utils/pattern';
import { buildExample } from './buildExample';

/**
 * The pattern a generator state builds, laid out on its paper, and the last
 * pattern that built, which keeps showing while a field is invalid.
 */
export const usePatternBuild = (state: GeneratorState) => {
  const { slug } = state;
  const {
    input,
    errors: inputErrors,
    result,
  } = useMemo(() => buildState(state), [state]);
  const fresh = result?.ok ? result.pattern : undefined;
  const [lastValid, setLastValid] = useState<Pattern>(
    () => fresh ?? buildExample(slug),
  );
  if (fresh && fresh !== lastValid) setLastValid(fresh);
  const pattern = fresh ?? lastValid;
  const paper = PAPERS[state.paper];
  const layout = useMemo(
    () => layoutPattern(pattern.pieces, paper),
    [pattern, paper],
  );
  const geometryError =
    result && !result.ok
      ? { field: result.field, message: result.message }
      : undefined;
  const errors: FieldErrors = {
    ...inputErrors,
    ...(geometryError?.field
      ? { [geometryError.field]: geometryError.message }
      : {}),
  };
  return {
    input,
    errors,
    pattern,
    layout,
    paper,
    stale: fresh === undefined,
  };
};
