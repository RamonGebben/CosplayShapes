import { describe, expect, it } from 'vitest';
import { embedSnippet, embedUrl } from '.';

const options = {
  slug: 'cone',
  search: 'v=1&unit=cm&circumference=32.0&height=15.0',
  summary: 'Cone · 32 × 15 cm · EVA 6 mm',
  mode: 'view',
  theme: 'auto',
  size: 'landscape',
} as const;

describe('embedUrl', () => {
  it('is the share query on the embed route, defaults left out', () => {
    expect(embedUrl(options)).toBe(
      'https://cosplayshapes.com/embed/cone?v=1&unit=cm&circumference=32.0&height=15.0',
    );
  });

  it('adds the embed params that differ from the defaults', () => {
    expect(
      embedUrl({ ...options, mode: 'edit', theme: 'dark', origin: '' }),
    ).toBe(
      '/embed/cone?v=1&unit=cm&circumference=32.0&height=15.0&mode=edit&theme=dark',
    );
  });
});

describe('embedSnippet', () => {
  it('is a lazy, sandboxed frame titled with the pattern', () => {
    expect(embedSnippet(options)).toBe(
      [
        '<iframe',
        '  src="https://cosplayshapes.com/embed/cone?v=1&amp;unit=cm&amp;circumference=32.0&amp;height=15.0"',
        '  title="Cone · 32 × 15 cm · EVA 6 mm (CosplayShapes)"',
        '  width="640" height="400" loading="lazy"',
        '  style="border:0;max-width:100%"',
        '  sandbox="allow-scripts allow-same-origin allow-downloads allow-popups allow-popups-to-escape-sandbox"',
        '  allow="fullscreen"></iframe>',
      ].join('\n'),
    );
  });

  it('fills the width when responsive', () => {
    expect(embedSnippet({ ...options, size: 'responsive' })).toContain(
      'width="100%" height="420"',
    );
  });

  it('escapes the title', () => {
    expect(
      embedSnippet({ ...options, summary: 'Horn "big" <left>' }),
    ).toContain('title="Horn &quot;big&quot; &lt;left&gt; (CosplayShapes)"');
  });
});
