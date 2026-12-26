import { describe, expect, it } from 'vitest';
import { edgeBevels, edgeMarks, inside } from '~/utils/assembly';
import { getMaterial, type MaterialId } from '~/utils/materials';
import { buildPattern, type BuildInput, type PatternEdge } from '.';

const ROUND = { sides: 8, width: 60, depth: 60, height: 20, below: 20 };
const OVAL = { ...ROUND, depth: 45 };

const input = (
  dims: Record<string, number>,
  {
    double = false,
    material = 'eva',
    thicknessMm = 0,
  }: { double?: boolean; material?: MaterialId; thicknessMm?: number } = {},
): BuildInput => ({
  dims,
  options: { double },
  material: getMaterial(material),
  thicknessMm,
  seamMm: 0,
});

const build = (...args: Parameters<typeof input>) => {
  const result = buildPattern('bipyramid', input(...args));
  if (!result.ok) throw new Error(result.message);
  return result.pattern;
};

const lengthOf = ({ points: [a, b] }: PatternEdge) =>
  Math.hypot(b[0] - a[0], b[1] - a[1]);

const tabCount = (piece: {
  outline: Array<unknown>;
  cutLine: Array<unknown>;
}) => (piece.cutLine.length - piece.outline.length) / 2;

describe('bipyramid', () => {
  it('cuts a circular gem’s facets all alike, corners on the circle', () => {
    const { pieces } = build(ROUND);
    expect(pieces.map(piece => [piece.name, piece.cut])).toEqual([
      ['Facets', 8],
      ['Base', 1],
    ]);
    const [girdle, toPoint] = pieces[0].edges;
    expect(lengthOf(girdle)).toBeCloseTo(60 * Math.sin(Math.PI / 8), 6);
    expect(lengthOf(toPoint)).toBeCloseTo(Math.hypot(30, 20), 6);
  });

  it('makes a regular gem for any count when width and depth match', () => {
    const { facts } = build({ ...ROUND, sides: 6, width: 100, depth: 100 });
    const size = facts.find(fact => fact.label === 'Outside size');
    // Corner to corner side to side, flat to flat front to back.
    expect(size?.lengths?.[0]).toBeCloseTo(100, 6);
    expect(size?.lengths?.[1]).toBeCloseTo(50 * Math.sqrt(3), 6);
  });

  it('cuts mirror-image twins of an oval gem flipped', () => {
    const { pieces } = build(OVAL);
    expect(pieces.map(piece => [piece.cut, piece.flipped ?? 0])).toEqual([
      [4, 2],
      [4, 2],
      [1, 0],
    ]);
  });

  it('reaches the width and depth asked for when the facets allow', () => {
    const size = (sides: number) =>
      build({ ...OVAL, sides }).facts.find(
        fact => fact.label === 'Outside size',
      )?.lengths;
    // Multiples of 4 put corners at the sides and the front.
    [4, 8, 12].forEach(sides => {
      expect(size(sides)?.[0]).toBeCloseTo(60, 6);
      expect(size(sides)?.[1]).toBeCloseTo(45, 6);
    });
    // Other even counts put corners at the sides.
    [6, 10].forEach(sides => expect(size(sides)?.[0]).toBeCloseTo(60, 6));
  });

  it('gives every edge of a join the same length', () => {
    [
      build(OVAL),
      build(OVAL, { double: true }),
      build({ ...OVAL, sides: 5, below: 30 }, { double: true }),
      build(OVAL, { material: 'paper' }),
    ].forEach(({ pieces }) => {
      const byJoin = Map.groupBy(
        pieces.flatMap(piece => piece.edges),
        edge => edge.join,
      );
      byJoin.forEach(edges => {
        const [first] = edges.map(lengthOf);
        edges.forEach(edge => expect(lengthOf(edge)).toBeCloseTo(first, 6));
      });
    });
  });

  it('shares pieces between the two points when they match, but not for card', () => {
    expect(build(ROUND, { double: true }).pieces).toHaveLength(1);
    expect(
      build(ROUND, { double: true, material: 'paper' }).pieces,
    ).toHaveLength(2);
    const lopsided = build({ ...ROUND, below: 40 }, { double: true });
    expect(lopsided.pieces.map(piece => piece.name)).toEqual([
      'Top facets',
      'Bottom facets',
    ]);
  });

  it.each([
    [ROUND, false],
    [OVAL, false],
    [OVAL, true],
    [{ ...OVAL, sides: 7, below: 30 }, true],
    [{ ...ROUND, sides: 3 }, true],
  ])(
    'puts exactly one card tab on every seam (%o, double %s)',
    (dims, double) => {
      const { pieces } = build(dims, { double, material: 'paper' });
      const seams = dims.sides * (double ? 3 : 2);
      const tabs = pieces.reduce(
        (sum, piece) => sum + tabCount(piece) * piece.cut,
        0,
      );
      expect(tabs).toBe(seams);
    },
  );

  it('bevels a regular octahedron’s edges halfway at 35.3°', () => {
    // Corners on a circle as far out as the points are high.
    const { pieces } = build(
      { sides: 4, width: 100, depth: 100, height: 50, below: 50 },
      { double: true },
    );
    pieces[0].edges.forEach(edge =>
      expect(edge.bevel).toBeCloseTo(
        (180 - (Math.acos(-1 / 3) * 180) / Math.PI) / 2,
        6,
      ),
    );
  });

  it('sits foam facets on a straight-cut base, lifted by its thickness', () => {
    const { pieces, facts } = build(ROUND, { thicknessMm: 6 });
    const [facets, base] = pieces;
    base.edges.forEach(edge => expect(edge.bevel).toBe(0));
    const inradius = 30 * Math.cos(Math.PI / 8);
    const slope = (Math.atan((20 - 6) / inradius) * 180) / Math.PI;
    expect(facets.edges[0].bevel).toBeCloseTo(90 - slope, 6);
    expect(facts[0].lengths?.[2]).toBe(20);
  });

  it('marks bevels only for foam and Worbla', () => {
    (['paper', 'fabric', 'cardboard'] as const).forEach(material =>
      build(OVAL, { material }).pieces.forEach(piece =>
        piece.edges.forEach(edge => expect(edge.bevel).toBeUndefined()),
      ),
    );
    build(OVAL, { material: 'thermoplastic' }).pieces[0].edges.forEach(edge =>
      expect(edge.bevel).toBeGreaterThan(0),
    );
  });

  it('prints each bevel inside its piece, and none on a straight-cut edge', () => {
    const { pieces } = build(OVAL, { thicknessMm: 2 });
    pieces.forEach(piece => {
      const marks = edgeBevels(piece);
      marks.forEach(mark => expect(inside(mark.at, piece.outline)).toBe(true));
      expect(marks).toHaveLength(
        piece.name === 'Base' ? 0 : piece.edges.length,
      );
    });
    expect(edgeBevels(pieces[0]).map(mark => mark.text)).toEqual(
      pieces[0].edges.map(edge => `${Math.round(edge.bevel ?? 0)}°`),
    );
  });

  it('keeps angles and join numbers on a small stud’s narrow facets', () => {
    // Facets about 2 mm across inside: narrower than the usual inset.
    const { pieces } = build(
      { ...ROUND, width: 20, depth: 20, height: 8 },
      { thicknessMm: 2 },
    );
    pieces.forEach(piece => {
      [...edgeBevels(piece), ...edgeMarks(piece)].forEach(mark =>
        expect(inside(mark.at, piece.outline)).toBe(true),
      );
    });
  });

  it('never prints an angle on its edge’s join number', () => {
    const clearance = 5;
    const { pieces } = build(OVAL, { thicknessMm: 2 });
    pieces
      .filter(piece => piece.name !== 'Base')
      .forEach(piece => {
        const marks = edgeMarks(piece);
        edgeBevels(piece, undefined, clearance).forEach((bevel, edge) => {
          const [x, y] = marks[edge].at;
          expect(
            Math.hypot(bevel.at[0] - x, bevel.at[1] - y),
          ).toBeGreaterThanOrEqual(clearance * 0.99);
        });
      });
  });

  it('refuses foam too thick for the facets to keep an inside face', () => {
    const result = buildPattern(
      'bipyramid',
      input(
        { ...ROUND, width: 20, depth: 20, height: 12 },
        { thicknessMm: 10 },
      ),
    );
    expect(result).toMatchObject({ ok: false, field: 'thickness' });
  });
});
