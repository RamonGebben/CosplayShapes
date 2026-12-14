import { describe, expect, it } from 'vitest';
import { buildState, initialState } from '~/utils/generatorState';
import { llmsText } from '~/utils/llms';
import { MATERIALS } from '~/utils/materials';
import { PATTERN_LINKS_PATH, SITE, shapePath } from '~/utils/seo';
import { SHAPES } from '~/utils/shapes';
import { hasSettings, stateFromSearch, toSearch } from '~/utils/shareUrl';
import { exampleQuery, patternLinksText } from '.';

describe('patternLinksText', () => {
  const text = patternLinksText();

  it('documents every key a share link writes, for every shape', () => {
    SHAPES.forEach(shape => {
      const keys = [
        ...new URLSearchParams(toSearch(initialState(shape.slug))).keys(),
      ];
      keys.forEach(key => {
        expect(text, `${shape.slug}: ${key}`).toContain(`\`${key}\``);
      });
    });
  });

  it('gives each shape its own section with its address', () => {
    SHAPES.forEach(shape => {
      expect(text).toContain(`### ${shape.name}: \`${shapePath(shape.slug)}\``);
    });
  });

  it('lists every material', () => {
    MATERIALS.forEach(material => {
      expect(text).toContain(`| \`${material.id}\` | ${material.name} |`);
    });
  });

  it('carries no HTML', () => {
    expect(text).not.toMatch(/<[a-z][^>]*>/);
  });
});

describe('exampleQuery', () => {
  it.each(SHAPES.map(shape => [shape.slug, shape] as const))(
    'opens %s set up, and builds a pattern',
    (_, shape) => {
      const search = new URLSearchParams(exampleQuery(shape));
      expect(hasSettings(search)).toBe(true);
      const { errors, result } = buildState(
        stateFromSearch(shape.slug, search),
      );
      expect(errors).toEqual({});
      expect(result?.ok).toBe(true);
    },
  );
});

describe('llmsText', () => {
  it('points to the pattern link reference', () => {
    expect(llmsText()).toContain(`(${SITE.url}${PATTERN_LINKS_PATH})`);
  });
});
