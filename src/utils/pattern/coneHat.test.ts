import { describe, expect, it } from 'vitest';
import { assemblySteps, edgeMarks, inside } from '~/utils/assembly';
import { getMaterial } from '~/utils/materials';
import { bounds, buildPattern, type BuildInput, type Polyline } from '.';
import { signedArea } from './geometry';

const HAT = {
  head: 550,
  ease: 20,
  height: 400,
  brimWidth: 150,
  droop: 0,
  brimParts: 1,
};

const CURLED = {
  head: 550,
  ease: 20,
  tip: 10,
  length: 400,
  bend: 150,
  sections: 6,
  brimWidth: 150,
  droop: 0,
  brimParts: 1,
};

const input = (
  dims: Record<string, number>,
  overrides: Partial<BuildInput> = {},
): BuildInput => ({
  dims,
  options: { tabs: false },
  material: getMaterial('eva'),
  thicknessMm: 0,
  seamMm: 0,
  ...overrides,
});

const build = (...args: Parameters<typeof buildPattern>) => {
  const result = buildPattern(...args);
  if (!result.ok) throw new Error(result.message);
  return result.pattern;
};

const pathLength = (points: Polyline) =>
  points
    .slice(1)
    .reduce(
      (sum, [x, y], index) =>
        sum + Math.hypot(x - points[index][0], y - points[index][1]),
      0,
    );

type Built = ReturnType<typeof build>;

const piece = (pattern: Built, name: string) => {
  const found = pattern.pieces.find(item => item.name === name);
  if (!found) throw new Error(`no ${name}`);
  return found;
};

const edge = (pattern: Built, name: string, key: string) => {
  const found = piece(pattern, name).edges.find(item => item.keys[0] === key);
  if (!found) throw new Error(`no ${key} edge on ${name}`);
  return found;
};

describe('cone hat', () => {
  it('fits the crown and the brim to the head plus room, joined to each other', () => {
    const pattern = build('cone-hat', input(HAT));
    const crown = edge(pattern, 'Crown', 'head');
    const brim = edge(pattern, 'Brim', 'head');
    expect(pathLength(crown.points)).toBeCloseTo(570, 0);
    expect(pathLength(brim.points)).toBeCloseTo(570, 0);
    expect(crown.join).toBe(brim.join);
  });

  it('cuts the crown as the cone, one piece with one seam', () => {
    const hat = build('cone-hat', input(HAT));
    const cone = build(
      'cone',
      input({ circumference: 570, height: 400 }, { options: { ends: false } }),
    );
    const crown = piece(hat, 'Crown');
    expect(crown.cut).toBe(1);
    expect(crown.outline).toEqual(cone.pieces[0].outline);
  });

  it('makes a flat brim one ring as wide as the brim, round a head-sized hole', () => {
    const pattern = build('cone-hat', input(HAT));
    const brim = piece(pattern, 'Brim');
    expect(brim.holes).toHaveLength(1);
    const across = bounds(brim.outline).width;
    const hole = bounds(brim.holes[0].outline).width;
    expect((across - hole) / 2).toBeCloseTo(150, 0);
    expect(brim.edges.some(item => item.keys.includes('brimParts'))).toBe(
      false,
    );
  });

  it('splits the brim into equal parts that join each other', () => {
    const pattern = build('cone-hat', input({ ...HAT, brimParts: 4 }));
    const part = piece(pattern, 'Brim part');
    expect(part.cut).toBe(4);
    expect(part.holes).toHaveLength(0);
    const sides = part.edges.filter(item => item.keys.includes('brimParts'));
    expect(sides).toHaveLength(2);
    expect(sides[0].join).toBe(sides[1].join);
    expect(
      pathLength(edge(pattern, 'Brim part', 'head').points) * 4,
    ).toBeCloseTo(570, 0);
  });

  it('unrolls a drooping brim as a ring with a gap that slopes it down', () => {
    const pattern = build('cone-hat', input({ ...HAT, droop: 20 }));
    const brim = piece(pattern, 'Brim');
    expect(brim.holes).toHaveLength(0);
    expect(
      brim.edges.filter(item => item.keys.includes('brimParts')),
    ).toHaveLength(2);
    // Still head-sized on the inside, and the brim width along the slope.
    expect(pathLength(edge(pattern, 'Brim', 'head').points)).toBeCloseTo(
      570,
      0,
    );
    const slope = (20 * Math.PI) / 180;
    const radius = 570 / (2 * Math.PI) + 150 * Math.cos(slope);
    expect(pathLength(edge(pattern, 'Brim', 'brimWidth').points)).toBeCloseTo(
      2 * Math.PI * radius,
      0,
    );
    const { profile } = pattern.model as {
      profile: Array<readonly [number, number]>;
    };
    expect(profile[0][0]).toBeCloseTo(radius, 6);
    expect(profile[0][1]).toBeCloseTo(-150 * Math.sin(slope), 6);
  });

  it('adds a row of tabs round the crown that fold on the head opening', () => {
    const plain = build('cone-hat', input(HAT));
    const tabbed = build('cone-hat', input(HAT, { options: { tabs: true } }));
    const crown = piece(tabbed, 'Crown');
    expect(crown.folds.length).toBeGreaterThan(5);
    expect(piece(plain, 'Crown').folds).toHaveLength(0);
    // The tabs stick out past the bottom edge; the outline stays the same.
    expect(bounds(crown.cutLine).height).toBeGreaterThan(
      bounds(crown.outline).height,
    );
    expect(Math.abs(signedArea(crown.cutLine))).toBeGreaterThan(
      Math.abs(signedArea(crown.outline)),
    );
  });

  it('keeps the tabs no deeper than half a narrow brim', () => {
    const pattern = build(
      'cone-hat',
      input({ ...HAT, brimWidth: 16 }, { options: { tabs: true } }),
    );
    const crown = piece(pattern, 'Crown');
    expect(
      bounds(crown.cutLine).height - bounds(crown.outline).height,
    ).toBeLessThanOrEqual(8 + 1e-6);
  });

  it('joins the crown seam, then the brim parts, then the crown to the brim', () => {
    const steps = assemblySteps(
      build('cone-hat', input({ ...HAT, brimParts: 3 })).pieces,
    );
    expect(steps).toHaveLength(3);
    expect(steps[0]).toContain('A');
    expect(steps[1]).toContain('B');
  });

  it('sets the brim label and join marks on the brim, not in the opening', () => {
    const pattern = build('cone-hat', input(HAT));
    const brim = piece(pattern, 'Brim');
    const [hole] = brim.holes;
    expect(inside(brim.label, hole.outline)).toBe(false);
    expect(inside(brim.label, brim.outline)).toBe(true);
    edgeMarks(brim).forEach(mark =>
      expect(inside(mark.at, hole.outline)).toBe(false),
    );
  });

  it.each([1, 2, 3, 5])(
    'notches the crown wherever the brim in %i parts has a notch or a seam',
    parts => {
      const pattern = build('cone-hat', input({ ...HAT, brimParts: parts }));
      const crown = piece(pattern, 'Crown');
      // Quarters for a whole ring; otherwise every part's middle and seam.
      expect(crown.notches).toHaveLength(parts === 1 ? 3 : 2 * parts - 1);
    },
  );

  it('refuses a droop steeper than 45°', () => {
    expect(
      buildPattern('cone-hat', input({ ...HAT, droop: 50 })),
    ).toMatchObject({ ok: false, field: 'droop' });
  });
});

describe('curled cone hat', () => {
  it('opens the base section to the head plus room and joins it to the brim', () => {
    const pattern = build('curled-cone-hat', input(CURLED));
    const base = edge(pattern, 'Base section', 'head');
    const brim = edge(pattern, 'Brim', 'head');
    expect(pathLength(base.points)).toBeCloseTo(570, 0);
    expect(base.join).toBe(brim.join);
    expect(pattern.pieces.map(item => item.id)).toEqual([
      'A',
      'B',
      'C',
      'D',
      'E',
      'F',
      'G',
    ]);
  });

  it('builds the brim into the solid model below the crown', () => {
    const pattern = build('curled-cone-hat', input({ ...CURLED, droop: 15 }));
    if (pattern.model.kind !== 'solid') throw new Error('Expected a solid');
    const lowest = Math.min(...pattern.model.vertices.map(([, y]) => y));
    expect(lowest).toBeCloseTo(-150 * Math.sin((15 * Math.PI) / 180), 6);
  });

  it('tabs only the base section when joining tabs are on', () => {
    const pattern = build(
      'curled-cone-hat',
      input(CURLED, { options: { tabs: true } }),
    );
    expect(piece(pattern, 'Base section').folds.length).toBeGreaterThan(5);
    expect(piece(pattern, 'Section 2').folds).toHaveLength(0);
  });

  it('joins the crown together before the brim goes on', () => {
    const steps = assemblySteps(
      build('curled-cone-hat', input({ ...CURLED, brimParts: 2 })).pieces,
    );
    expect(steps[steps.length - 1]).toContain('G');
  });

  it('refuses a curl that brings the tip back down through the brim', () => {
    expect(
      buildPattern(
        'curled-cone-hat',
        input({ ...CURLED, length: 600, bend: 270, sections: 8 }),
      ),
    ).toMatchObject({ ok: false, field: 'bend' });
  });

  it('notches the base section to meet a brim in three parts', () => {
    const pattern = build(
      'curled-cone-hat',
      input({ ...CURLED, brimParts: 3 }),
    );
    const quarters = build('curled-cone-hat', input(CURLED));
    // Three tip-side notches stay; the base has five, not three.
    expect(piece(pattern, 'Base section').notches).toHaveLength(8);
    expect(piece(quarters, 'Base section').notches).toHaveLength(6);
  });

  it('keeps card seam tabs their usual depth when joining tabs are on', () => {
    const card = { material: getMaterial('paper') };
    const plain = piece(
      build('curled-cone-hat', input(CURLED, card)),
      'Section 2',
    );
    const tabbed = piece(
      build(
        'curled-cone-hat',
        input(CURLED, { ...card, options: { tabs: true } }),
      ),
      'Section 2',
    );
    expect(tabbed.cutLine).toEqual(plain.cutLine);
  });

  it('refuses a tip as wide as the head opening', () => {
    expect(
      buildPattern('curled-cone-hat', input({ ...CURLED, tip: 600 })),
    ).toMatchObject({ ok: false, field: 'tip' });
  });
});
