import { describe, expect, it } from 'vitest';
import { PROFILES, SITE } from '~/utils/seo';
import { SHAPES } from '~/utils/shapes';
import {
  breadcrumbSchema,
  faqSchema,
  shapeAppPage,
  shapeCrumb,
  shapeListSchema,
  webApplicationSchema,
  websiteSchema,
} from '.';

describe('webApplicationSchema', () => {
  it('describes the site as a free web app', () => {
    expect(webApplicationSchema()).toMatchObject({
      '@type': 'WebApplication',
      name: 'CosplayShapes',
      url: SITE.url,
      isAccessibleForFree: true,
      offers: { price: '0' },
    });
  });

  it('points a shape page at its own URL', () => {
    expect(webApplicationSchema(shapeAppPage('dome')).url).toBe(
      `${SITE.url}/dome`,
    );
  });
});

describe('websiteSchema', () => {
  it('names who publishes the site and where else to find them', () => {
    const { publisher } = websiteSchema();
    expect(publisher.name).toBe(SITE.name);
    expect(publisher.sameAs).toContain(PROFILES.instagram);
  });
});

describe('breadcrumbSchema', () => {
  it('leads from the homepage to the shape', () => {
    expect(
      breadcrumbSchema([
        shapeCrumb('cone'),
        { name: 'Horn pattern', path: '/patterns/horn' },
      ]).itemListElement.map(item => [item.position, item.item]),
    ).toEqual([
      [1, SITE.url],
      [2, `${SITE.url}/cone`],
      [3, `${SITE.url}/patterns/horn`],
    ]);
  });
});

describe('shapeListSchema', () => {
  it('lists every shape page in order', () => {
    const items = shapeListSchema().itemListElement;
    expect(items).toHaveLength(SHAPES.length);
    expect(items.map(item => item.position)).toEqual(
      SHAPES.map((_, index) => index + 1),
    );
  });
});

describe('faqSchema', () => {
  it('leaves out a page without questions', () => {
    expect(faqSchema([])).toBeUndefined();
  });

  it('pairs each question with its plain-text answer', () => {
    expect(
      faqSchema([{ question: 'Free?', html: '<p>Yes.</p>', text: 'Yes.' }]),
    ).toMatchObject({
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Free?',
          acceptedAnswer: { '@type': 'Answer', text: 'Yes.' },
        },
      ],
    });
  });
});
