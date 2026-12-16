import type { GeneratorState } from '~/utils/generatorState';
import type { ShapeSlug } from '~/utils/shapes';

/**
 * Every event the site sends to Umami, with the data each carries. Values are
 * picked from short lists (shape, format, paper...), never measurements, so
 * Umami's breakdowns stay readable.
 */
export interface AnalyticsEvents {
  /** A pattern file was made and handed to the browser. */
  'pattern-download': {
    shape: ShapeSlug;
    format: 'pdf' | 'svg';
    /** The page it came from: the shape's, a use page's, or the embed. */
    page: string;
    source: 'generator' | 'embed';
    paper: GeneratorState['paper'];
    material: GeneratorState['material'];
    unit: GeneratorState['unit'];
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

type Umami = {
  track: (event: string, data?: Record<string, string>) => void;
};

/** What Umami's script puts on the window, when it has loaded. */
const umami = () =>
  typeof window === 'undefined'
    ? undefined
    : (window as Window & { umami?: Umami }).umami;

/**
 * Sends an event to Umami. Does nothing when the script isn't there (no
 * website ID, a blocker, the server), and never throws into the caller.
 */
export const track = <Name extends keyof AnalyticsEvents>(
  name: Name,
  data: AnalyticsEvents[Name],
) => {
  try {
    umami()?.track(name, data);
  } catch {
    // Analytics must never break a download or a share.
  }
};
