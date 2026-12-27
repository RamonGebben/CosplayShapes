import type { GeneratorState } from '~/utils/generatorState';
import { withoutSizes } from '~/utils/shareUrl';
import type { ShapeSlug } from '~/utils/shapes';

/**
 * Every event the site sends to Umami, with the data each carries. Values are
 * picked from short lists (shape, format, paper...) so Umami's breakdowns stay
 * readable. No event carries measurements: they're the maker's body, and the
 * site promises they stay in the browser.
 */
export interface AnalyticsEvents {
  /** A pattern file was made and handed to the browser. */
  'pattern-download': {
    shape: ShapeSlug;
    format: 'pdf' | 'svg';
    /**
     * The page it came from: the shape's or a use page's. An embed reports
     * its shape's page; `source` tells the two apart.
     */
    page: string;
    source: 'generator' | 'embed';
    paper: GeneratorState['paper'];
    material: GeneratorState['material'];
    unit: GeneratorState['unit'];
    /**
     * The share link's query without the sizes (`v=1&unit=cm&...`): options,
     * choices, material, thickness, seam and paper.
     */
    settings: string;
    /** Whether the sizes were changed from the shape's example. */
    customSize: boolean;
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

/** A pattern download, with the settings it was made with read off `state`. */
export const trackDownload = (
  state: GeneratorState,
  event: Pick<
    AnalyticsEvents['pattern-download'],
    'shape' | 'format' | 'page' | 'source'
  >,
) =>
  track('pattern-download', {
    ...event,
    paper: state.paper,
    material: state.material,
    unit: state.unit,
    ...withoutSizes(state),
  });
