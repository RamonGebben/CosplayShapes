/**
 * schema.org JSON-LD for search engines and AI answers. Server only: it reads
 * the page copy from `content/`.
 */
import {
  homeCopy,
  shapeCopy,
  type CopyMeta,
  type Question,
} from '~/utils/copy';
import { PROFILES, SITE, shapePath } from '~/utils/seo';
import { TIERS, getShape, type ShapeSlug } from '~/utils/shapes';

const FEATURES = [
  'Patterns from your own measurements, in cm or inches',
  'True-scale PDF tiled across A4, Letter, A3, Tabloid or plotter-size pages with alignment marks',
  'SVG export for Cricut, laser and vinyl cutters',
  'Allowance for EVA foam thickness and fabric seam allowance',
  'Free, no account, everything stays in your browser',
];

const pageUrl = (slug: ShapeSlug) => `${SITE.url}${shapePath(slug)}`;

const organization = {
  '@type': 'Organization',
  '@id': `${SITE.url}/#organization`,
  name: SITE.name,
  url: SITE.url,
  logo: `${SITE.url}/icon.svg`,
  sameAs: Object.values(PROFILES),
};

/** The site itself, with who makes it. */
export const websiteSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE.url}/#website`,
  name: SITE.name,
  url: SITE.url,
  description: homeCopy().meta.description,
  inLanguage: 'en',
  publisher: organization,
});

/** A page that opens the generator: a shape's, or one for a single build. */
export interface AppPage {
  /** What the page is called, e.g. "Bracer pattern". */
  name: string;
  path: string;
  meta: CopyMeta;
}

/** A shape page, as the structured data names it. */
export const shapeAppPage = (slug: ShapeSlug): AppPage => ({
  name: `${getShape(slug).name} pattern template`,
  path: shapePath(slug),
  meta: shapeCopy(slug).meta,
});

/** schema.org WebApplication for the whole site or one generator page. */
export const webApplicationSchema = (page?: AppPage) => {
  const meta = page?.meta ?? homeCopy().meta;
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: page ? `${page.name} · ${SITE.name}` : SITE.name,
    url: `${SITE.url}${page?.path ?? ''}`,
    description: meta.description,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    featureList: FEATURES,
    keywords: meta.keywords.join(', '),
    audience: {
      '@type': 'Audience',
      audienceType: 'Cosplayers, prop makers and crafters',
    },
    publisher: { '@id': organization['@id'] },
  };
};

/** One step of a breadcrumb trail below the homepage. */
export interface Crumb {
  name: string;
  path: string;
}

/** Home, then each step: the trail search results show above the title. */
export const breadcrumbSchema = (trail: Array<Crumb>) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { name: SITE.name, item: SITE.url },
    ...trail.map(({ name, path }) => ({ name, item: `${SITE.url}${path}` })),
  ].map((crumb, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    ...crumb,
  })),
});

/** The crumb for a shape page. */
export const shapeCrumb = (slug: ShapeSlug): Crumb => ({
  name: `${getShape(slug).name} pattern`,
  path: shapePath(slug),
});

/** Every shape page, in the order the homepage shows them. */
export const shapeListSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Cosplay pattern templates by shape',
  itemListElement: TIERS.flatMap(tier =>
    tier.categories.flatMap(category => category.shapes),
  ).map((shape, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: `${shape.name} pattern template`,
    url: pageUrl(shape.slug),
  })),
});

/** A page's questions and answers, or nothing when it has none. */
export const faqSchema = (questions: Array<Question>) =>
  questions.length === 0
    ? undefined
    : {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: questions.map(({ question, text }) => ({
          '@type': 'Question',
          name: question,
          acceptedAnswer: { '@type': 'Answer', text },
        })),
      };
