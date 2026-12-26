import { describe, expect, it } from 'vitest';
import { PAPERS, layoutPattern } from '~/utils/layout';
import { getMaterial } from '~/utils/materials';
import { buildPattern } from '~/utils/pattern';
import { patternSvg, toPath } from '.';

describe('toPath', () => {
  it('draws and closes a path through the points', () => {
    expect(
      toPath(
        [
          [0, 0],
          [10, 0],
          [10, 5],
        ],
        true,
      ),
    ).toBe('M0 0 L10 0 L10 5 Z');
  });
});

describe('patternSvg', () => {
  it('sizes the drawing in millimetres for cutting software', () => {
    const result = buildPattern('box', {
      dims: { width: 100, depth: 50, height: 80 },
      options: { lid: false },
      material: getMaterial('paper'),
      thicknessMm: 0,
      seamMm: 0,
    });
    if (!result.ok) throw new Error(result.message);
    const layout = layoutPattern(result.pattern.pieces, PAPERS.a4);
    const svg = patternSvg(layout, 'Card');
    expect(svg).toContain(
      `width="${Math.round(layout.width * 1000) / 1000}mm"`,
    );
    expect(svg).toContain('class="score"');
  });

  it('writes the numbers marked on a net’s faces, light grey', () => {
    const result = buildPattern('polyhedron-die', {
      dims: { size: 150 },
      options: { numbers: true },
      choices: { faces: '12', measure: 'across' },
      material: getMaterial('paper'),
      thicknessMm: 0,
      seamMm: 0,
    });
    if (!result.ok) throw new Error(result.message);
    const svg = patternSvg(
      layoutPattern(result.pattern.pieces, PAPERS.a4),
      'Card',
    );
    const numbers = [...svg.matchAll(/<text class="face"[^>]*>(\d+)<\/text>/g)];
    expect(
      numbers.map(([, text]) => Number(text)).sort((a, b) => a - b),
    ).toEqual(Array.from({ length: 12 }, (_, index) => index + 1));
  });
});
