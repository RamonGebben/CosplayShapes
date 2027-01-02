import { describe, expect, it } from 'vitest';
import { getMaterial } from '~/utils/materials';
import { buildPattern, type Piece } from '~/utils/pattern';
import {
  SHAPES,
  getExampleChoices,
  getExampleDims,
  resolveDims,
  type ShapeSlug,
} from '~/utils/shapes';
import { TAIL, assemblySteps, bubblePath, cutText, edgeMarks, inside } from '.';

const build = (
  slug: ShapeSlug,
  options: Record<string, boolean>,
  material: 'eva' | 'paper' = 'eva',
) => {
  const shape = SHAPES.find(item => item.slug === slug)!;
  const result = buildPattern(slug, {
    dims: resolveDims(shape, getExampleDims(shape), options),
    options,
    choices: getExampleChoices(shape),
    material: getMaterial(material),
    thicknessMm: 0,
    seamMm: 0,
  });
  if (!result.ok) throw new Error(result.message);
  return result.pattern.pieces;
};

/**
 * Every option on, so every cap, lid and base is in the pattern. Wearing it
 * as a helmet adds no pieces, and most examples are smaller than a head, so
 * that one is tested on its own.
 */
const allOn = (slug: ShapeSlug) =>
  Object.fromEntries(
    SHAPES.find(item => item.slug === slug)!
      .options.filter(({ key }) => key !== 'helmet')
      .map(({ key }) => [key, true]),
  );

const HEAD_KEYS = ['head', 'ease'];

/** Every option on, helmet too, at five times the example size to fit a head. */
const buildHelmet = (slug: ShapeSlug, material: 'eva' | 'paper' = 'eva') => {
  const shape = SHAPES.find(item => item.slug === slug)!;
  const options = { ...allOn(slug), helmet: true };
  const scaled = Object.fromEntries(
    shape.fields.map(field => [
      field.key,
      field.kind === 'length' && !HEAD_KEYS.includes(field.key)
        ? field.example * 5
        : field.example,
    ]),
  );
  const result = buildPattern(slug, {
    dims: resolveDims(shape, scaled, options),
    options,
    choices: getExampleChoices(shape),
    material: getMaterial(material),
    thicknessMm: 0,
    seamMm: 0,
  });
  if (!result.ok) throw new Error(result.message);
  return result.pattern;
};

const HELMETS = SHAPES.filter(shape =>
  shape.options.some(({ key }) => key === 'helmet'),
).map(({ slug }) => slug);

const joins = (pieces: Array<Piece>) =>
  pieces.flatMap(piece =>
    piece.edges.flatMap(edge =>
      edge.join === undefined ? [] : [{ piece, join: edge.join }],
    ),
  );

describe('joins', () => {
  it.each(
    SHAPES.flatMap(({ slug }) =>
      (['eva', 'paper'] as const).map(material => [slug, material] as const),
    ),
  )('give every %s edge (in %s) a partner', (slug, material) => {
    const pieces = build(slug, allOn(slug), material);
    const all = joins(pieces);
    expect(all.length).toBeGreaterThan(0);
    [...new Set(all.map(({ join }) => join))].forEach(join => {
      const edges = all.filter(item => item.join === join);
      // Two edges, or one on a piece cut more than once to meet its copy.
      const copies = edges.reduce((sum, { piece }) => sum + piece.cut, 0);
      expect(copies).toBeGreaterThanOrEqual(2);
    });
  });

  it('numbers joins from 1 with no gaps', () => {
    SHAPES.forEach(({ slug }) => {
      const numbers = [
        ...new Set(joins(build(slug, allOn(slug))).map(({ join }) => join)),
      ].sort((a, b) => a - b);
      expect(numbers).toEqual(numbers.map((_, index) => index + 1));
    });
  });
});

describe('helmets', () => {
  it.each(
    HELMETS.flatMap(slug =>
      (['eva', 'paper'] as const).map(material => [slug, material] as const),
    ),
  )(
    'leave the %s head opening (in %s) free and join the rest',
    (slug, material) => {
      const { pieces } = buildHelmet(slug, material);
      const opening = pieces.flatMap(piece =>
        piece.edges.filter(edge => edge.keys.includes('head')),
      );
      const holes = pieces.flatMap(piece => piece.holes);
      expect(opening.length + holes.length).toBeGreaterThan(0);
      opening.forEach(edge => expect(edge.join).toBeUndefined());
      const all = joins(pieces);
      [...new Set(all.map(({ join }) => join))].forEach(join => {
        const copies = all
          .filter(item => item.join === join)
          .reduce((sum, { piece }) => sum + piece.cut, 0);
        expect(copies).toBeGreaterThanOrEqual(2);
      });
    },
  );

  it('set every edge mark inside its piece', () => {
    HELMETS.forEach(slug =>
      buildHelmet(slug).pieces.forEach(piece =>
        edgeMarks(piece).forEach(mark =>
          expect(inside(mark.at, piece.outline)).toBe(true),
        ),
      ),
    );
  });
});

describe('steps at a hub', () => {
  it('join a cap to every gore it closes', () => {
    const pieces = build('paraboloid-dish', { ends: true });
    const cap = pieces[pieces.length - 1];
    const rim = cap.edges[0].join!;
    expect(assemblySteps(pieces).at(-1)).toBe(
      `Join ${cap.id} to A and B along the edges marked ${rim}.`,
    );
  });
});

describe('edgeMarks', () => {
  it('sets every mark inside its piece', () => {
    SHAPES.forEach(({ slug }) => {
      build(slug, allOn(slug)).forEach(piece =>
        edgeMarks(piece).forEach(mark =>
          expect(inside(mark.at, piece.outline)).toBe(true),
        ),
      );
    });
  });

  it('points each tail back at its edge, stopping just short of it', () => {
    const [front] = build('box', {});
    const inset = 5;
    // The front's right edge is x = its width; its mark sits inside it.
    const right = edgeMarks(front, inset).find(mark => mark.join === 2)!;
    expect(right.toward[0]).toBeCloseTo(1, 9);
    expect(right.toward[1]).toBeCloseTo(0, 9);
    const radius = 2;
    const tip = bubblePath(right.at, right.toward, radius)
      .match(/L([\d.-]+) ([\d.-]+)Z$/)!
      .slice(1)
      .map(Number);
    expect(tip[0]).toBeCloseTo(right.at[0] + radius * (1 + TAIL), 2);
    expect(tip[1]).toBeCloseTo(right.at[1], 2);
    expect(tip[0]).toBeLessThan(right.at[0] + inset);
  });

  it('gives both edges of a join the same number', () => {
    const [front, side] = build('box', { lid: true });
    // A front's left edge meets a side's right edge: both are 1.
    expect(edgeMarks(front).map(mark => mark.join)).toEqual([3, 2, 3, 1]);
    expect(edgeMarks(side).map(mark => mark.join)).toEqual([4, 1, 4, 2]);
  });
});

describe('cutText', () => {
  it('splits off the flipped copies', () => {
    const pieces = build('ellipsoid', {});
    expect(pieces.map(cutText)).toEqual([
      'Cut 2 + 2 flipped',
      'Cut 2 + 2 flipped',
    ]);
    expect(cutText(build('sphere', {})[0])).toBe('Cut 8');
  });
});

describe('assemblySteps', () => {
  it('walks the joins in order', () => {
    expect(assemblySteps(build('cylinder', { ends: true }))).toEqual([
      'Close A on itself along the edges marked 1.',
      'Join A to B along the edges marked 2.',
    ]);
  });

  it('puts the sections that close on themselves on one line', () => {
    const steps = assemblySteps(build('curved-horn', {}));
    expect(steps[0]).toMatch(
      /^Close each piece on itself.*A along 1, B along 2/,
    );
    expect(steps[1]).toMatch(/^Join A to B along the edges marked/);
  });

  it('joins copies of one piece to each other', () => {
    expect(assemblySteps(build('sphere', {}))).toEqual([
      'Join the A pieces to each other along the edges marked 1.',
    ]);
  });
});
