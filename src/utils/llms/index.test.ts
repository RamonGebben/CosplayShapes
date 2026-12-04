import { describe, expect, it } from 'vitest';
import { SITE } from '~/utils/seo';
import { SHAPES } from '~/utils/shapes';
import { llmsText } from '.';

describe('llmsText', () => {
  const text = llmsText();

  it('opens with the site name and a one-line summary', () => {
    const [title, , summary] = text.split('\n');
    expect(title).toBe(`# ${SITE.name}`);
    expect(summary.startsWith('> ')).toBe(true);
  });

  it('links every shape page', () => {
    SHAPES.forEach(shape => {
      expect(text).toContain(`(${SITE.url}/${shape.slug})`);
    });
  });

  it('carries no HTML', () => {
    expect(text).not.toMatch(/<[a-z][^>]*>/);
  });
});
