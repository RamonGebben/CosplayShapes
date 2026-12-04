import type { MetadataRoute } from 'next';
import { allPagePaths } from '~/utils/pages';
import { SITE } from '~/utils/seo';

const sitemap = (): MetadataRoute.Sitemap =>
  allPagePaths().map(path => ({
    url: `${SITE.url}${path === '/' ? '' : path}`,
    changeFrequency: 'monthly',
    priority: path === '/' ? 1 : 0.8,
  }));

export default sitemap;
