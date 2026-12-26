import { describe, expect, it } from 'vitest';
import { edgeBevels, edgeMarks, inside } from '~/utils/assembly';
import { getMaterial, type MaterialId } from '~/utils/materials';
import { buildPattern, type BuildInput, type PatternEdge } from '.';

const ROUND = { sides: 8, width: 60, depth: 60, height: 20, below: 20 };
const OVAL = { ...ROUND, depth: 45 };

const input = (
  dims: Record<string, number>,
  {
    taper = false,
    clipped = false,
    double = false,
    material = 'eva',
    thicknessMm = 0,
  }: {
    taper?: boolean;
    clipped?: boolean;
    double?: boolean;
    material?: MaterialId;
    thicknessMm?: number;
  } = {},
): BuildInput => ({
  dims,
  options: { double, taper, clipped },
  material: getMaterial(material),
  thicknessMm,
  seamMm: 0,
});

const buildShape =
  (slug: 'bipyramid' | 'brilliant-cut' | 'crystal-point' | 'step-cut') =>
  (...args: Parameters<typeof input>) => {
    const result = buildPattern(slug, input(...args));
    if (!result.ok) throw new Error(result.message);
    return result.pattern;
  };

const build = buildShape('bipyramid');
const buildBrilliant = buildShape('brilliant-cut');
const buildCrystal = buildShape('crystal-point');
const buildStep = buildShape('step-cut');

const sameLengthJoins = (pieces: ReturnType<typeof build>['pieces']) =>
  Map.groupBy(
    pieces.flatMap(piece => piece.edges),
    edge => edge.join,
  ).forEach(edges => {
    const [first] = edges.map(lengthOf);
    edges.forEach(edge => expect(lengthOf(edge)).toBeCloseTo(first, 6));
  });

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
    ].forEach(({ pieces }) => sameLengthJoins(pieces));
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

const CUT = {
  sides: 8,
  width: 100,
  depth: 100,
  table: 55,
  height: 20,
  below: 35,
};
const OVAL_CUT = { ...CUT, depth: 75 };

describe('brilliant cut', () => {
  it('says to cut a flat back straight down, with or without thickness', () => {
    [0, 4].forEach(thicknessMm => {
      const { notes } = buildBrilliant(CUT, { thicknessMm });
      expect(notes.some(note => note.startsWith('Cut the base'))).toBe(true);
    });
    const { notes } = buildBrilliant(CUT, { double: true });
    expect(notes.some(note => note.startsWith('Cut the base'))).toBe(false);
  });

  it('slopes the facets from the widest part up to a flat top', () => {
    const { pieces } = buildBrilliant(CUT);
    expect(pieces.map(piece => [piece.name, piece.cut])).toEqual([
      ['Facets', 8],
      ['Flat top', 1],
      ['Base', 1],
    ]);
    const [girdle, , topEdge] = pieces[0].edges;
    expect(lengthOf(girdle)).toBeCloseTo(100 * Math.sin(Math.PI / 8), 6);
    expect(lengthOf(topEdge)).toBeCloseTo(55 * Math.sin(Math.PI / 8), 6);
    pieces[1].edges.forEach(edge =>
      expect(lengthOf(edge)).toBeCloseTo(55 * Math.sin(Math.PI / 8), 6),
    );
  });

  it('meets the flat top halfway, at half the facets’ slope', () => {
    const { pieces } = buildBrilliant(CUT);
    const across = (size: number) => (size / 2) * Math.cos(Math.PI / 8);
    const slope = Math.atan(20 / (across(100) - across(55)));
    pieces[1].edges.forEach(edge =>
      expect(edge.bevel).toBeCloseTo((slope * 90) / Math.PI, 6),
    );
  });

  it('keeps an oval gem’s top oval', () => {
    const { facts } = buildBrilliant(OVAL_CUT);
    const top = facts.find(fact => fact.label === 'Flat top')?.lengths;
    expect(top?.[0]).toBeCloseTo(55, 6);
    expect(top?.[1]).toBeCloseTo((55 * 75) / 100, 6);
  });

  it('gives every edge of a join the same length', () => {
    [
      buildBrilliant(OVAL_CUT),
      buildBrilliant(OVAL_CUT, { double: true }),
      buildBrilliant({ ...OVAL_CUT, sides: 7 }, { double: true }),
      buildBrilliant(OVAL_CUT, { material: 'paper' }),
    ].forEach(({ pieces }) => sameLengthJoins(pieces));
  });

  it.each([
    [CUT, false],
    [OVAL_CUT, true],
    [{ ...OVAL_CUT, sides: 7 }, true],
  ])(
    'puts exactly one card tab on every seam (%o, double %s)',
    (dims, double) => {
      const { pieces } = buildBrilliant(dims, { double, material: 'paper' });
      const seams = dims.sides * (double ? 4 : 3);
      const tabs = pieces.reduce(
        (sum, piece) => sum + tabCount(piece) * piece.cut,
        0,
      );
      expect(tabs).toBe(seams);
    },
  );

  it('refuses a flat top as wide as the gem', () => {
    const result = buildPattern('brilliant-cut', input({ ...CUT, table: 100 }));
    expect(result).toMatchObject({ ok: false, field: 'table' });
  });
});

const CRYSTAL = {
  sides: 6,
  width: 50,
  depth: 50,
  length: 120,
  tip: 35,
  topWidth: 35,
  bottomTip: 25,
};

describe('crystal point', () => {
  it('gives an inward-folding edge a negative bevel on both its sides', () => {
    // A long tip on a short, narrowing column dips in where they meet.
    const { pieces, facts } = buildCrystal(
      { ...CRYSTAL, topWidth: 20, length: 30, tip: 100 },
      { taper: true },
    );
    const inward = pieces.flatMap(piece =>
      piece.edges.filter(edge => (edge.bevel ?? 0) < 0),
    );
    expect(inward.length).toBeGreaterThan(0);
    Map.groupBy(inward, edge => edge.join).forEach(edges => {
      expect(edges).toHaveLength(2);
      expect(edges[0].bevel).toBeCloseTo(edges[1].bevel ?? 0, 6);
    });
    // The largest bevel counts either way.
    const steepest = Math.max(
      ...pieces.flatMap(piece =>
        piece.edges.map(edge => Math.abs(edge.bevel ?? 0)),
      ),
    );
    expect(
      facts.find(fact => fact.label === 'Largest bevel')?.degrees,
    ).toBeCloseTo(steepest, 6);
    expect(
      pieces.flatMap(piece => edgeBevels(piece).map(bevel => bevel.text)),
    ).toContain(`${Math.round(inward[0].bevel ?? 0)}°`);
  });

  it('cuts a straight crystal’s sides, tip facets and flat bottom', () => {
    const { pieces } = buildCrystal(CRYSTAL);
    expect(pieces.map(piece => [piece.name, piece.cut])).toEqual([
      ['Sides', 6],
      ['Tip facets', 6],
      ['Bottom', 1],
    ]);
    // A hexagon's side is as long as its corners are far from the middle.
    const [bottom, side] = pieces[0].edges;
    expect(lengthOf(bottom)).toBeCloseTo(25, 6);
    expect(lengthOf(side)).toBeCloseTo(120, 6);
  });

  it('bevels a hexagonal column at 30° and its square-on bottom at 45°', () => {
    const { pieces } = buildCrystal(CRYSTAL);
    const [bottom, side] = pieces[0].edges;
    expect(side.bevel).toBeCloseTo(30, 6);
    expect(bottom.bevel).toBeCloseTo(45, 6);
  });

  it('narrows a tapered column to the width under the tip', () => {
    const { pieces } = buildCrystal(CRYSTAL, { taper: true });
    const [bottom, , top] = pieces[0].edges;
    expect(lengthOf(bottom)).toBeCloseTo(25, 6);
    expect(lengthOf(top)).toBeCloseTo(17.5, 6);
  });

  it('refuses a width under the tip that flares the column out', () => {
    const result = buildPattern(
      'crystal-point',
      input({ ...CRYSTAL, topWidth: 60 }, { taper: true }),
    );
    expect(result).toMatchObject({ ok: false, field: 'topWidth' });
  });

  it('gives a double crystal’s longest edge to the bottom point too', () => {
    const { facts } = buildCrystal(CRYSTAL, { double: true });
    const bottom = facts.find(
      fact => fact.label === 'Longest edge to the bottom point',
    );
    // Corners 25 mm out, the bottom point 25 mm below them.
    expect(bottom?.lengths?.[0]).toBeCloseTo(Math.hypot(25, 25), 6);
  });

  it('points both ends when asked', () => {
    const { pieces, facts } = buildCrystal(CRYSTAL, { double: true });
    expect(pieces.map(piece => piece.name)).toEqual([
      'Sides',
      'Tip facets',
      'Bottom tip facets',
    ]);
    expect(facts[0].lengths?.[2]).toBe(25 + 120 + 35);
  });

  it('gives every edge of a join the same length', () => {
    [
      buildCrystal({ ...CRYSTAL, depth: 35 }, { taper: true, double: true }),
      buildCrystal({ ...CRYSTAL, sides: 5 }, { taper: true }),
      buildCrystal(CRYSTAL, { material: 'paper', double: true }),
    ].forEach(({ pieces }) => sameLengthJoins(pieces));
  });

  it.each([
    [CRYSTAL, false],
    [{ ...CRYSTAL, depth: 35 }, true],
    [{ ...CRYSTAL, sides: 5 }, true],
  ])(
    'puts exactly one card tab on every seam (%o, double %s)',
    (dims, double) => {
      const { pieces } = buildCrystal(dims, {
        double,
        taper: true,
        material: 'paper',
      });
      const seams = dims.sides * (double ? 5 : 4);
      const tabs = pieces.reduce(
        (sum, piece) => sum + tabCount(piece) * piece.cut,
        0,
      );
      expect(tabs).toBe(seams);
    },
  );
});

const STEP = {
  steps: 1,
  width: 80,
  depth: 60,
  table: 50,
  height: 20,
  corner: 12,
  below: 30,
};

describe('step cut', () => {
  it('sets the flat top in the same distance on every side', () => {
    const { facts, pieces } = buildStep(STEP);
    expect(facts.find(fact => fact.label === 'Flat top')?.lengths).toEqual([
      50, 30,
    ]);
    expect(pieces.map(piece => [piece.name, piece.cut])).toEqual([
      ['Facets', 2],
      ['Facets', 2],
      ['Flat top', 1],
      ['Base', 1],
    ]);
  });

  it('clips the corners into an octagon, all four corner facets alike', () => {
    const { pieces } = buildStep(STEP, { clipped: true });
    const corners = pieces.find(piece => piece.cut === 4);
    expect(corners?.flipped).toBeUndefined();
    expect(lengthOf(corners!.edges[0])).toBeCloseTo(12 * Math.SQRT2, 6);
  });

  it('flattens each step towards the top', () => {
    const { model } = buildStep({ ...STEP, steps: 3 });
    if (model.kind !== 'solid') throw new Error('Expected a solid model');
    // The middle of the front, ring by ring: girdle, then three steps.
    const front = [0, 1, 2, 3].map(ring => {
      const [a, b] = [model.vertices[ring * 4], model.vertices[ring * 4 + 1]];
      return [(a[1] + b[1]) / 2, (a[2] + b[2]) / 2] as const;
    });
    const slopes = front
      .slice(1)
      .map(([y, z], index) => (y - front[index][0]) / (front[index][1] - z));
    expect(slopes[0]).toBeGreaterThan(slopes[1]);
    expect(slopes[1]).toBeGreaterThan(slopes[2]);
  });

  it('gives every edge of a join the same length', () => {
    [
      buildStep({ ...STEP, steps: 3 }, { clipped: true }),
      buildStep({ ...STEP, steps: 2 }, { clipped: true, double: true }),
      buildStep(STEP, { material: 'paper', double: true }),
    ].forEach(({ pieces }) => sameLengthJoins(pieces));
  });

  it.each([
    [1, false, false],
    [2, true, false],
    [3, true, true],
    [2, false, true],
  ])(
    'puts exactly one card tab on every seam (%i steps, clipped %s, double %s)',
    (steps, clipped, double) => {
      const { pieces } = buildStep(
        { ...STEP, steps },
        { clipped, double, material: 'paper' },
      );
      const corners = clipped ? 8 : 4;
      const rings = double ? 2 * steps + 1 : steps + 1;
      const bands = double ? 2 * steps : steps;
      const seams = corners * (rings + bands);
      const tabs = pieces.reduce(
        (sum, piece) => sum + tabCount(piece) * piece.cut,
        0,
      );
      expect(tabs).toBe(seams);
    },
  );

  it('refuses corners that meet in the middle', () => {
    const result = buildPattern(
      'step-cut',
      input({ ...STEP, corner: 30 }, { clipped: true }),
    );
    expect(result).toMatchObject({ ok: false, field: 'corner' });
  });

  it('asks for bigger corners when they close up before the flat top', () => {
    const result = buildPattern(
      'step-cut',
      input({ ...STEP, corner: 5 }, { clipped: true }),
    );
    expect(result).toMatchObject({ ok: false, field: 'corner' });
    expect(result.ok ? '' : result.message).toMatch(/bigger/);
  });

  it('refuses a flat top too narrow for the depth', () => {
    const result = buildPattern('step-cut', input({ ...STEP, table: 15 }));
    expect(result).toMatchObject({ ok: false, field: 'table' });
  });
  it.each([
    [1, false],
    [2, false],
    [3, false],
    [2, true],
    [3, true],
  ])(
    'folds every edge outwards, steps underneath too (%i steps, clipped %s)',
    (steps, clipped) => {
      const { pieces } = buildStep(
        { ...STEP, steps },
        { clipped, double: true },
      );
      pieces.forEach(piece =>
        piece.edges.forEach(edge =>
          expect(edge.bevel).toBeGreaterThanOrEqual(0),
        ),
      );
    },
  );
});
