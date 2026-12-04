/**
 * Every page the site serves, by path. Server only: the use and material
 * pages come from the files in `content/`.
 */
import { materialSlugs, patternSlugs } from '~/utils/copy';
import { materialPath, patternPath, sitemapPaths } from '~/utils/seo';

export const allPagePaths = () => [
  ...sitemapPaths(),
  ...patternSlugs().map(patternPath),
  ...materialSlugs().map(materialPath),
];
