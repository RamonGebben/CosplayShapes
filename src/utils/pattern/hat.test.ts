import { describe, expect, it } from 'vitest';
import { assemblySteps, edgeMarks, inside } from '~/utils/assembly';
import { getMaterial } from '~/utils/materials';
import { bounds, buildPattern, type BuildInput, type Polyline } from '.';
import { TAU } from './geometry';

const HAT = {
  circumference: 1260,
  height: 150,
  gores: 8,
  head: 550,
  ease: 20,
  ringParts: 1,
  curlDepth: 40,
  bandDepth: 40,
};

const input = (
  dims: Partial<typeof HAT> = {},
  overrides: Partial<BuildInput> = {},
): BuildInput => ({
  dims: { ...HAT, ...dims },
  options: { curl: false, band: false },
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

const piece = (pattern: ReturnType<typeof build>, name: string) => {
  const found = pattern.pieces.find(item => item.name === name);
  if (!found) throw new Error(`no ${name}`);
  return found;
};

const edge = (pattern: ReturnType<typeof build>, name: string, key: string) => {
  // By an edge's own key: a gore's seams also light for the curl.
  const found = piece(pattern, name).edges.find(item => item.keys[0] === key);
  if (!found) throw new Error(`no ${key} edge on ${name}`);
  return found;
};

describe('hat dome', () => {
  it('closes the rim with a ring and cuts the head opening to head plus room', () => {
    const pattern = build('hat-dome', input());
    const ring = piece(pattern, 'Base ring');
    expect(bounds(ring.outline).width).toBeCloseTo(1260 / Math.PI, 0);
    expect(ring.holes).toHaveLength(1);
    expect(pathLength(edge(pattern, 'Base ring', 'head').points)).toBeCloseTo(
      570,
      0,
    );
  });

  it('makes the gores meet the ring all the way round', () => {
    const pattern = build('hat-dome', input());
    const goreBottom = edge(pattern, 'Gore', 'circumference');
    const ringOuter = edge(pattern, 'Base ring', 'circumference');
    expect(goreBottom.join).toBe(ringOuter.join);
    expect(pathLength(goreBottom.points) * 8).toBeCloseTo(
      pathLength(ringOuter.points),
      0,
    );
  });

  it('rolls a curled rim under by the curl depth and meets the ring there', () => {
    const pattern = build(
      'hat-dome',
      input({}, { options: { curl: true, band: false } }),
    );
    const { profile } = pattern.model as {
      profile: Array<readonly [number, number]>;
    };
    expect(Math.min(...profile.map(([, y]) => y))).toBeCloseTo(-40, 6);
    const goreBottom = edge(pattern, 'Gore', 'curlDepth');
    const ringOuter = edge(pattern, 'Base ring', 'curlDepth');
    expect(goreBottom.join).toBe(ringOuter.join);
    expect(pathLength(goreBottom.points) * 8).toBeCloseTo(
      pathLength(ringOuter.points),
      0,
    );
    // The curl brings the ring's edge in from the rim.
    expect(pathLength(ringOuter.points)).toBeLessThan(1260);
  });

  it('splits the ring into equal parts that join each other', () => {
    const pattern = build('hat-dome', input({ ringParts: 4 }));
    const part = piece(pattern, 'Ring part');
    expect(part.cut).toBe(4);
    expect(part.holes).toBeUndefined();
    const sides = part.edges.filter(item => item.keys.includes('ringParts'));
    expect(sides).toHaveLength(2);
    expect(sides[0].join).toBe(sides[1].join);
    expect(
      pathLength(edge(pattern, 'Ring part', 'circumference').points),
    ).toBeCloseTo(1260 / 4, 0);
  });

  it('adds a head band as long as the opening, joined into it', () => {
    const pattern = build(
      'hat-dome',
      input({}, { options: { curl: false, band: true } }),
    );
    const band = piece(pattern, 'Head band');
    const { width, height } = bounds(band.outline);
    expect(width).toBeCloseTo(570, 6);
    expect(height).toBeCloseTo(40, 6);
    expect(edge(pattern, 'Head band', 'head').join).toBe(
      edge(pattern, 'Base ring', 'head').join,
    );
  });

  it('puts the band in before the ring closes the cap', () => {
    const steps = assemblySteps(
      build('hat-dome', input({ ringParts: 2 }, { options: { band: true } }))
        .pieces,
    );
    expect(steps.findIndex(step => step.includes('C'))).toBeLessThan(
      steps.findIndex(step => step.includes('Join A')),
    );
  });

  it('allows no room for padding but not less', () => {
    expect(buildPattern('hat-dome', input({ ease: 0 })).ok).toBe(true);
    expect(buildPattern('hat-dome', input({ ease: -5 }))).toMatchObject({
      ok: false,
      field: 'ease',
    });
  });

  it('refuses a head opening as wide as the cap', () => {
    expect(buildPattern('hat-dome', input({ head: 1250 }))).toMatchObject({
      ok: false,
      field: 'head',
    });
  });

  it('refuses a curl that reaches the head opening', () => {
    expect(
      buildPattern(
        'hat-dome',
        input({ curlDepth: 200 }, { options: { curl: true } }),
      ),
    ).toMatchObject({ ok: false, field: 'curlDepth' });
  });

  it('refuses a band taller than the cap is deep over the head', () => {
    expect(
      buildPattern(
        'hat-dome',
        input({ bandDepth: 160 }, { options: { band: true } }),
      ),
    ).toMatchObject({ ok: false, field: 'bandDepth' });
  });

  it('puts fabric seam allowance into the head opening', () => {
    const pattern = build(
      'hat-dome',
      input({}, { material: getMaterial('fabric'), seamMm: 10 }),
    );
    const [hole] = piece(pattern, 'Base ring').holes ?? [];
    expect(bounds(hole.cutLine).width).toBeCloseTo(
      bounds(hole.outline).width - 20,
      0,
    );
  });

  it('sets the ring label and join marks on the ring, not in the opening', () => {
    const pattern = build('hat-dome', input({}, { options: { band: true } }));
    const ring = piece(pattern, 'Base ring');
    const [hole] = ring.holes ?? [];
    expect(inside(ring.label, hole.outline)).toBe(false);
    expect(inside(ring.label, ring.outline)).toBe(true);
    edgeMarks(ring).forEach(mark =>
      expect(inside(mark.at, hole.outline)).toBe(false),
    );
  });

  it('keeps the opening the same size when a foam band lines it', () => {
    const pattern = build(
      'hat-dome',
      input({}, { options: { band: true }, thicknessMm: 6 }),
    );
    const bandLength = bounds(piece(pattern, 'Head band').outline).width;
    expect(bandLength).toBeCloseTo(TAU * (570 / TAU + 3), 6);
  });
});
