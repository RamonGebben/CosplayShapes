import { describe, expect, it } from 'vitest';
import { allPagePaths } from '~/utils/pages';
import { SITE } from '~/utils/seo';
import { SHAPES } from '~/utils/shapes';
import { buildPattern } from '~/utils/pattern';
import { toBuildInput } from '~/utils/generatorState';
import { stateFromSearch } from '~/utils/shareUrl';
import {
  embedCopy,
  homeCopy,
  materialCopy,
  materialSlugs,
  parseCopyFile,
  patternCopy,
  patternSlugs,
  shapeCopy,
  toText,
} from '.';

const pages = [
  { name: 'home', copy: homeCopy() },
  { name: 'embed', copy: embedCopy() },
  ...SHAPES.map(shape => ({ name: shape.slug, copy: shapeCopy(shape.slug) })),
  ...patternSlugs().map(slug => ({
    name: `patterns/${slug}`,
    copy: patternCopy(slug),
  })),
  ...materialSlugs().map(slug => ({
    name: `materials/${slug}`,
    copy: materialCopy(slug),
  })),
];

describe('parseCopyFile', () => {
  const file = [
    '---',
    'title: A title',
    'heading: A heading',
    '---',
    '',
    'The intro.',
    '',
    '## Making it',
    '',
    'Some **bold** advice.',
    '',
    '### A detail',
    '',
    'More.',
    '',
    '## Questions',
    '',
    '### Is it free?',
    '',
    "Yes, it's free.",
  ].join('\n');

  it('reads the frontmatter', () => {
    expect(parseCopyFile(file).data).toEqual({
      title: 'A title',
      heading: 'A heading',
    });
  });

  it('keeps the paragraphs before the first section as the intro', () => {
    expect(parseCopyFile(file).intro).toBe('<p>The intro.</p>\n');
  });

  it('splits sections at ## and moves their subheadings down a level', () => {
    const { sections } = parseCopyFile(file);
    expect(sections.map(section => section.heading)).toEqual(['Making it']);
    expect(sections[0].html).toContain('<strong>bold</strong>');
    expect(sections[0].html).toContain('<h4>A detail</h4>');
  });

  it('reads each ### under Questions as a question and its answer', () => {
    expect(parseCopyFile(file).questions).toEqual([
      {
        question: 'Is it free?',
        html: '<p>Yes, it&#39;s free.</p>\n',
        text: "Yes, it's free.",
      },
    ]);
  });

  it('refuses a file without frontmatter', () => {
    expect(() => parseCopyFile('# Just text', 'x.md')).toThrow('x.md: missing');
  });
});

describe('toText', () => {
  it('drops tags and decodes entities', () => {
    expect(toText('<p>Foam &amp; <a href="/x">card</a>.</p>')).toBe(
      'Foam & card.',
    );
  });
});

describe('page copy', () => {
  it.each(pages)(
    '$name: keeps the title short enough for results',
    ({ copy }) => {
      // The layout appends " · CosplayShapes" to every page but the homepage.
      expect(`${copy.meta.title} · ${SITE.name}`.length).toBeLessThanOrEqual(
        85,
      );
    },
  );

  it.each(pages)('$name: keeps the description to a snippet', ({ copy }) => {
    expect(copy.meta.description.length).toBeGreaterThanOrEqual(100);
    expect(copy.meta.description.length).toBeLessThanOrEqual(170);
  });

  it.each(pages)('$name: has keywords, none twice', ({ copy }) => {
    const { keywords } = copy.meta;
    expect(keywords.length).toBeGreaterThan(0);
    expect(new Set(keywords).size).toBe(keywords.length);
  });

  it.each(pages)('$name: has an intro, sections and questions', ({ copy }) => {
    expect(copy.introText.length).toBeGreaterThan(0);
    expect(copy.sections.length).toBeGreaterThanOrEqual(3);
    expect(copy.questions.length).toBeGreaterThanOrEqual(2);
  });

  it.each(pages)('$name: only links to pages that exist', ({ copy }) => {
    const html = [
      copy.intro,
      ...copy.sections.map(section => section.html),
      ...copy.questions.map(question => question.html),
    ].join('');
    const links = [...html.matchAll(/href="([^"]+)"/g)].map(match => match[1]);
    links
      .filter(link => link.startsWith('/'))
      .forEach(link => expect(allPagePaths()).toContain(link));
  });

  it('gives every page its own title, description and heading', () => {
    (['title', 'description', 'heading'] as const).forEach(field => {
      const values = pages.map(page => page.copy.meta[field]);
      expect(new Set(values).size).toBe(values.length);
    });
  });
});

describe('shape copy', () => {
  it.each(SHAPES)('$slug: names the shape in its title', shape => {
    expect(shapeCopy(shape.slug).meta.title.toLowerCase()).toContain(
      shape.name.toLowerCase(),
    );
  });

  it.each(SHAPES)('$slug: links to other shapes, not itself', shape => {
    const { related } = shapeCopy(shape.slug).meta;
    expect(related.length).toBeGreaterThan(0);
    expect(related).not.toContain(shape.slug);
  });
});

describe('use page copy', () => {
  it('has use pages', () => {
    expect(patternSlugs().length).toBeGreaterThan(0);
  });

  it.each(patternSlugs())('%s: its preset builds a pattern', slug => {
    const { shape, preset } = patternCopy(slug).meta;
    const state = stateFromSearch(shape, new URLSearchParams(preset));
    const { input, errors } = toBuildInput(state);
    expect(errors).toEqual({});
    expect(buildPattern(shape, input).ok).toBe(true);
  });

  it.each(patternSlugs())('%s: names its build in the title', slug => {
    const { meta } = patternCopy(slug);
    expect(meta.title.toLowerCase()).toContain(meta.name.toLowerCase());
  });

  it.each(patternSlugs())('%s: links to other shapes than its own', slug => {
    const { shape, related } = patternCopy(slug).meta;
    expect(related).not.toContain(shape);
  });
});

describe('material page copy', () => {
  it('has a page for every material', () => {
    expect(
      materialSlugs()
        .map(slug => materialCopy(slug).meta.material)
        .sort(),
    ).toEqual(['cardboard', 'eva', 'fabric', 'paper', 'thermoplastic']);
  });
});
