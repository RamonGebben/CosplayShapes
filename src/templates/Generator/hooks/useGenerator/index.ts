import { useAtom } from 'jotai';
import { useReducer, useState } from 'react';
import { usePatternBuild } from '~/hooks/usePatternBuild';
import {
  generatorReducer,
  initialState,
  parsePreferences,
  type GeneratorAction,
  type Preferences,
} from '~/utils/generatorState';
import type { ShapeSlug } from '~/utils/shapes';
import { hasSettings, stateFromSearch, type Search } from '~/utils/shareUrl';
import { preferencesAtom } from '../../state/preferences';

/** The preference an action changes, if it changes one. */
const preferenceOf = (
  action: GeneratorAction,
): Partial<Preferences> | undefined => {
  if (action.type === 'unit') return { unit: action.unit };
  if (action.type === 'material') return { material: action.material };
  if (action.type === 'paper') return { paper: action.paper };
  return undefined;
};

/**
 * The generator's state: what was typed, the pattern it builds, and the last
 * pattern that built, which the stage keeps showing while a field is invalid.
 * It starts from the settings in the page's query, if any; else from the
 * page's preset, such as a bracer's sizes on the bracer page; else from the
 * example in the maker's remembered preferences.
 */
export const useGenerator = (
  slug: ShapeSlug,
  search: Search,
  preset?: Search,
) => {
  const [preferences, setPreferences] = useAtom(preferencesAtom);
  // While hydrating, the preferences are still the defaults the server used.
  const [state, reduce] = useReducer(generatorReducer, search, query =>
    hasSettings(query)
      ? stateFromSearch(slug, query)
      : preset
        ? stateFromSearch(slug, preset)
        : initialState(slug, parsePreferences(preferences)),
  );
  const [edited, setEdited] = useState(false);
  // Stored preferences arrive after hydration; until the maker changes
  // anything, a page opened without settings takes them up.
  const [applied, setApplied] = useState(preferences);
  if (preferences !== applied) {
    setApplied(preferences);
    if (!edited && hasSettings(search)) {
      // A link keeps what it sets; one that leaves out the unit or paper,
      // such as a material page's, takes the maker's own.
      const { unit, paper } = parsePreferences(preferences);
      if (unit && search.get('unit') === null) reduce({ type: 'unit', unit });
      if (paper && search.get('paper') === null)
        reduce({ type: 'paper', paper });
    } else if (!edited) {
      const { unit, paper } = parsePreferences(preferences);
      // A preset keeps its sizes and material: only the maker's unit, which
      // converts them, and paper carry over.
      if (preset) {
        if (unit) reduce({ type: 'unit', unit });
        if (paper) reduce({ type: 'paper', paper });
      } else
        reduce({
          type: 'preferences',
          preferences: parsePreferences(preferences),
        });
    }
  }

  /** A change the maker made, remembered when it's a preference. */
  const dispatch = (action: GeneratorAction) => {
    setEdited(true);
    reduce(action);
    const preference = preferenceOf(action);
    if (preference) setPreferences(current => ({ ...current, ...preference }));
  };
  const build = usePatternBuild(state);
  return { state, dispatch, edited, ...build };
};
