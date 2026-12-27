import {
  toBuildInput,
  initialState,
  type GeneratorState,
} from '~/utils/generatorState';
import { getShape, resolveOptions, type ShapeSlug } from '~/utils/shapes';
import { parseInput, toInputValue } from '~/utils/units';

/**
 * What a pattern was made with, one chartable property each. The shape's own
 * options and choices go under `option.<key>` and `choice.<key>`, the way
 * Umami names nested data.
 */
export type DownloadSettings = {
  paper: GeneratorState['paper'];
  material: GeneratorState['material'];
  unit: GeneratorState['unit'];
  /** Whether the sizes were changed from the shape's example. */
  customSize: boolean;
  compensate: boolean;
  /** The material thickness as typed, to the half millimetre. */
  thicknessMm: number;
  seam: boolean;
  /** The seam allowance to the millimetre, 0 when it is off. */
  seamMm: number;
} & Record<`option.${string}`, boolean> &
  Record<`choice.${string}`, string>;

/**
 * Every event the site sends to Umami, with the data each carries. Values are
 * picked from short lists (shape, format, paper...) so Umami's breakdowns stay
 * readable, and no event carries the maker's measurements.
 */
export interface AnalyticsEvents {
  /** A pattern file was made and handed to the browser. */
  'pattern-download': DownloadSettings & {
    shape: ShapeSlug;
    format: 'pdf' | 'svg';
    /**
     * The page it came from: the shape's or a use page's. An embed reports
     * its shape's page; `source` tells the two apart.
     */
    page: string;
    source: 'generator' | 'embed';
  };
  /** A link to the pattern was shared or copied. */
  'pattern-share': {
    shape: ShapeSlug;
    page: string;
    method: 'share-sheet' | 'clipboard';
  };
  /** Someone opened the embed code for a pattern. */
  'embed-code-open': { shape: ShapeSlug; page: string };
}

declare global {
  interface Window {
    /** Put there by Umami's script, once it has loaded. */
    umami?: { track: (event: string, data?: object) => void };
  }
}

/**
 * Sends an event to Umami. Does nothing when the script isn't there (no
 * website ID, a blocker, the server), and never throws into the caller.
 */
export const track = <Name extends keyof AnalyticsEvents>(
  name: Name,
  data: AnalyticsEvents[Name],
) => {
  try {
    if (typeof window !== 'undefined') window.umami?.track(name, data);
  } catch {
    // Analytics must never break a download or a share.
  }
};

/**
 * Each size as the pattern reads it, rounded the way the unit shows it, so
 * the same size typed as `60` or `60.0`, or given across, reads alike.
 */
const sizesAsRead = (state: GeneratorState) => {
  const { dims } = toBuildInput(state).input;
  return getShape(state.slug).fields.map(field =>
    field.kind === 'count'
      ? String(dims[field.key])
      : toInputValue(dims[field.key], state.unit),
  );
};

/**
 * The settings a pattern was made with, without its sizes: they're the
 * maker's body, and the site promises they stay in the browser. Only whether
 * they differ from the example is kept.
 */
export const downloadSettings = (state: GeneratorState): DownloadSettings => {
  const shape = getShape(state.slug);
  const example = sizesAsRead(initialState(state.slug, { unit: state.unit }));
  return {
    paper: state.paper,
    material: state.material,
    unit: state.unit,
    customSize: sizesAsRead(state).some(
      (size, index) => size !== example[index],
    ),
    compensate: state.compensate,
    thicknessMm: Math.round((parseInput(state.thickness) ?? 0) * 2) / 2,
    seam: state.seam,
    seamMm: Math.round(toBuildInput(state).input.seamMm),
    ...Object.fromEntries(
      Object.entries(resolveOptions(shape, state.options)).map(
        ([key, value]) => [`option.${key}`, value],
      ),
    ),
    ...Object.fromEntries(
      (shape.choices ?? []).map(({ key }) => [
        `choice.${key}`,
        state.choices[key],
      ]),
    ),
  };
};

/**
 * A pattern download, with the settings it was made with read off `state`.
 * Reading them can't throw into the download either.
 */
export const trackDownload = (
  state: GeneratorState,
  event: Pick<
    AnalyticsEvents['pattern-download'],
    'shape' | 'format' | 'page' | 'source'
  >,
) => {
  try {
    track('pattern-download', { ...event, ...downloadSettings(state) });
  } catch {
    // Analytics must never break a download.
  }
};
