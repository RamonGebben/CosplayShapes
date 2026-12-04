import { SHAPES, type ShapeSlug } from '~/utils/shapes';

/**
 * The site's fixed facts. Safe for client code; the titles, descriptions and
 * keywords are copy and live in `content/` (see `~/utils/copy`).
 */
export const SITE = {
  name: 'CosplayShapes',
  url: 'https://cosplayshapes.com',
} as const;

/** Where people find the maker and the project elsewhere. */
export const PROFILES = {
  instagram: 'https://www.instagram.com/kernel.cosplay/',
  kofi: 'https://ko-fi.com/T6T1M98RD',
  github: 'https://github.com/RamonGebben/CosplayShapes',
} as const;

export const shapePath = (slug: ShapeSlug) => `/${slug}`;

export const sitemapPaths = () => ['/', ...SHAPES.map(s => shapePath(s.slug))];
