import {
  embedParamsSearch,
  type EmbedMode,
  type EmbedTheme,
} from '~/utils/embedProtocol';
import { SITE } from '~/utils/seo';
import type { ShapeSlug } from '~/utils/shapes';

/** The frame sizes the snippet builder offers. */
export const EMBED_SIZES = {
  responsive: { label: 'Full width', width: '100%', height: 420 },
  landscape: { label: '640 × 400', width: '640', height: 400 },
  portrait: { label: '400 × 560', width: '400', height: 560 },
} as const;

export type EmbedSize = keyof typeof EMBED_SIZES;

export interface EmbedSnippetOptions {
  slug: ShapeSlug;
  /** The pattern's share query: `toSearch(state)`. */
  search: string;
  /** The pattern's one-line summary, for the frame's title. */
  summary: string;
  mode: EmbedMode;
  theme: EmbedTheme;
  size: EmbedSize;
  /** The site the embed loads from; the live one unless previewing. */
  origin?: string;
}

/** Everything a host needs to allow for: the PDF download and the link out. */
export const EMBED_SANDBOX =
  'allow-scripts allow-same-origin allow-downloads allow-popups allow-popups-to-escape-sandbox';

const escapeAttribute = (text: string) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

/** The embed's address for these settings. */
export const embedUrl = ({
  slug,
  search,
  mode,
  theme,
  origin = SITE.url,
}: Pick<
  EmbedSnippetOptions,
  'slug' | 'search' | 'mode' | 'theme' | 'origin'
>) => {
  const params = embedParamsSearch({ mode, theme });
  return `${origin}/embed/${slug}?${search}${params ? `&${params}` : ''}`;
};

/** The `<iframe>` a creator pastes into their page. */
export const embedSnippet = (options: EmbedSnippetOptions) => {
  const { width, height } = EMBED_SIZES[options.size];
  return [
    '<iframe',
    `  src="${escapeAttribute(embedUrl(options))}"`,
    `  title="${escapeAttribute(`${options.summary} (CosplayShapes)`)}"`,
    `  width="${width}" height="${height}" loading="lazy"`,
    '  style="border:0;max-width:100%"',
    `  sandbox="${EMBED_SANDBOX}"`,
    '  allow="fullscreen"></iframe>',
  ].join('\n');
};
