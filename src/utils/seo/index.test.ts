import { describe, expect, it } from 'vitest';
import { SHAPES } from '~/utils/shapes';
import { sitemapPaths } from '.';

describe('sitemapPaths', () => {
  it('lists the home page, every shape and the embedding guide', () => {
    expect(sitemapPaths()).toHaveLength(SHAPES.length + 2);
    expect(sitemapPaths()).toContain('/embed-a-pattern');
    expect(sitemapPaths()).toContain('/cone');
  });
});

describe('shape intros', () => {
  // The intro is what sets one generator apart from another above the fold.
  it('gives every shape its own intro', () => {
    const intros = SHAPES.map(shape => shape.intro);
    expect(new Set(intros).size).toBe(SHAPES.length);
  });

  it('keeps every intro to a short paragraph', () => {
    SHAPES.forEach(shape => {
      expect(shape.intro.length).toBeGreaterThanOrEqual(120);
      expect(shape.intro.length).toBeLessThanOrEqual(280);
    });
  });
});
