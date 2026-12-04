/**
 * schema.org JSON-LD for search engines and AI answers. Server only: it reads
 * the page copy from `content/`.
 */
import { homeCopy, shapeCopy, type Question } from '~/utils/copy';
import { PROFILES, SITE, shapePath } from '~/utils/seo';
import { SHAPES, getShape, type ShapeSlug } from '~/utils/shapes';

const FEATURES = [
  'Patterns from your own measurements, in cm or inches',
  'True-scale PDF tiled across A4, Letter, A3, Tabloid or plotter-size pages with alignment marks',
  'SVG export for Cricut, laser and vinyl cutters',
  'Allowance for EVA foam thickness and fabric seam allowance',
  'Free, no account, everything stays in your browser',
];

const pageUrl = (slug?: ShapeSlug) =>
  `${SITE.url}${slug ? shapePath(slug) : ''}`;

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

/** schema.org WebApplication for the whole site or one shape's page. */
export const webApplicationSchema = (slug?: ShapeSlug) => {
  const meta = slug ? shapeCopy(slug).meta : homeCopy().meta;
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: slug
      ? `${getShape(slug).name} pattern template · ${SITE.name}`
      : SITE.name,
    url: pageUrl(slug),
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

/** Home, then the shape: the trail search results show above the title. */
export const breadcrumbSchema = (slug: ShapeSlug) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: SITE.name, item: SITE.url },
    {
      '@type': 'ListItem',
      position: 2,
      name: `${getShape(slug).name} pattern`,
      item: pageUrl(slug),
    },
  ],
});

/** Every shape page, in the order the homepage shows them. */
export const shapeListSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Cosplay pattern templates by shape',
  itemListElement: SHAPES.map((shape, index) => ({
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
