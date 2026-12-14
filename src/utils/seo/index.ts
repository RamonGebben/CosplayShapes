import { SHAPES, getShape, type ShapeSlug } from '~/utils/shapes';

/**
 * The site's fixed facts. Safe for client code; the titles, descriptions and
 * keywords are copy and live in `content/` (see `~/utils/copy`).
 */
export const SITE = {
  name: 'CosplayShapes',
  url: 'https://cosplayshapes.com',
} as const;

/** The site's Instagram handle: follow it, and tag it in what you make. */
export const INSTAGRAM_HANDLE = '@cosplayshapes';

/** Where people find the project elsewhere. */
export const PROFILES = {
  instagram: 'https://www.instagram.com/cosplayshapes/',
  kofi: 'https://ko-fi.com/T6T1M98RD',
  github: 'https://github.com/RamonGebben/CosplayShapes',
} as const;

/** The maker's own Instagram, credited on the homepage. */
export const MAKER = {
  handle: '@kernel.cosplay',
  instagram: 'https://www.instagram.com/kernel.cosplay/',
} as const;

export const shapePath = (slug: ShapeSlug) => `/${slug}`;

/** The embeddable version of a shape's generator. */
export const embedPath = (slug: ShapeSlug) => `/embed/${slug}`;

/** The guide to embedding patterns on other sites. */
export const EMBED_GUIDE_PATH = '/embed-a-pattern';

/** The reference for building links that open a set-up pattern, for AI assistants. */
export const PATTERN_LINKS_PATH = '/pattern-links.md';

export const patternPath = (slug: string) => `/patterns/${slug}`;

export const materialPath = (slug: string) => `/materials/${slug}`;

/** A use page's link, marked with the shape it's made from. */
export const patternLink = (slug: string, name: string, shape: ShapeSlug) => ({
  href: patternPath(slug),
  label: `${name} pattern`,
  shape,
});

/** Links to shape pages, labelled the way the guide lists them. */
export const shapeLinks = (slugs: Array<ShapeSlug>) =>
  slugs.map(slug => ({
    href: shapePath(slug),
    label: `${getShape(slug).name} pattern`,
    shape: slug,
  }));

export const sitemapPaths = () => [
  '/',
  ...SHAPES.map(s => shapePath(s.slug)),
  EMBED_GUIDE_PATH,
];
