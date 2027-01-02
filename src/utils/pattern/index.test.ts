import { describe, expect, it } from 'vitest';
import { getMaterial } from '~/utils/materials';
import { bounds, buildPattern, type BuildInput, type Polyline } from '.';
import {
  arcSamples,
  notchAlong,
  offsetPolygon,
  rect,
  steps,
  tabRow,
  withTabs,
} from './geometry';
import { hornPoint, hornSections } from './tube';

const input = (
  dims: Record<string, number>,
  overrides: Partial<BuildInput> = {},
): BuildInput => ({
  dims,
  options: {},
  material: getMaterial('eva'),
  thicknessMm: 0,
  seamMm: 0,
  ...overrides,
});

const pathLength = (points: Polyline) =>
  points
    .slice(1)
    .reduce(
      (sum, [x, y], index) =>
        sum + Math.hypot(x - points[index][0], y - points[index][1]),
      0,
    );

const build = (...args: Parameters<typeof buildPattern>) => {
  const result = buildPattern(...args);
  if (!result.ok) throw new Error(result.message);
  return result.pattern;
};

const edgeLength = (
  pattern: ReturnType<typeof build>,
  key: string,
  piece = 0,
) => {
  const edge = pattern.pieces[piece].edges.find(item =>
    item.keys.includes(key),
  );
  return edge ? pathLength(edge.points) : NaN;
};

describe('buildPattern', () => {
  it('makes a cylinder wrap exactly as long as the circumference', () => {
    const pattern = build(
      'cylinder',
      input({ circumference: 280, height: 60 }),
    );
    const { width, height } = bounds(pattern.pieces[0].outline);
    expect(width).toBeCloseTo(280, 6);
    expect(height).toBeCloseTo(60, 6);
  });

  it('draws a foam wrap at mid-thickness, measured on the inside', () => {
    const pattern = build(
      'cylinder',
      input({ circumference: 280, height: 60 }, { thicknessMm: 6 }),
    );
    expect(bounds(pattern.pieces[0].outline).width).toBeCloseTo(
      280 + Math.PI * 6,
      6,
    );
  });

  it('rises an angled cylinder wrap from the short side to the tall side', () => {
    const pattern = build(
      'angled-cylinder',
      input({ circumference: 380, short: 120, tall: 180 }),
    );
    const { width, height } = bounds(pattern.pieces[0].outline);
    expect(width).toBeCloseTo(380, 6);
    expect(height).toBeCloseTo(180, 6);
    expect(edgeLength(pattern, 'short')).toBeCloseTo(120, 6);
    expect(edgeLength(pattern, 'tall')).toBeCloseTo(180, 6);
  });

  it('cuts an angled cylinder top cap to fit the slanted edge', () => {
    const pattern = build(
      'angled-cylinder',
      input(
        { circumference: 380, short: 120, tall: 180 },
        { options: { ends: true } },
      ),
    );
    const cap = pattern.pieces.find(piece => piece.name === 'Top cap');
    expect(cap).toBeDefined();
    const capEdge = cap?.edges[0].points ?? [];
    expect(pathLength(capEdge)).toBeCloseTo(edgeLength(pattern, 'top'), 1);
  });

  it('refuses an angled cylinder whose tall side is not taller', () => {
    const result = buildPattern(
      'angled-cylinder',
      input({ circumference: 380, short: 150, tall: 150 }),
    );
    expect(result).toMatchObject({ ok: false, field: 'tall' });
  });

  it('cuts elbow sections whose joints match and whose sides follow the bend', () => {
    const [circumference, bendRadius] = [250, 120];
    const radius = circumference / (2 * Math.PI);
    const pattern = build(
      'elbow',
      input({ circumference, bend: 90, radius: bendRadius, sections: 4 }),
    );
    const [end, middle] = pattern.pieces;
    expect([end.cut, middle.cut]).toEqual([2, 2]);
    const slant = Math.tan((30 * Math.PI) / 360);
    const seam = end.edges.find(edge => edge.keys.includes('seam'));
    expect(pathLength(seam?.points ?? [])).toBeCloseTo(
      (bendRadius - radius) * slant,
      6,
    );
    expect(bounds(end.outline).height).toBeCloseTo(
      (bendRadius + radius) * slant,
      6,
    );
    const joint = (piece: typeof end, index: number) =>
      pathLength(
        piece.edges.filter(edge => edge.keys.includes('joint'))[index].points,
      );
    expect(joint(end, 0)).toBeCloseTo(joint(middle, 0), 6);
    expect(joint(middle, 0)).toBeCloseTo(joint(middle, 1), 6);
  });

  it('makes a two-section elbow from two end sections', () => {
    const pattern = build(
      'elbow',
      input({ circumference: 250, bend: 45, radius: 120, sections: 2 }),
    );
    expect(pattern.pieces.map(piece => piece.cut)).toEqual([2]);
  });

  it('refuses an elbow that bends tighter than the tube', () => {
    const result = buildPattern(
      'elbow',
      input({ circumference: 250, bend: 90, radius: 30, sections: 4 }),
    );
    expect(result).toMatchObject({ ok: false, field: 'radius' });
  });

  it('asks for more elbow sections when a joint would turn past 90°', () => {
    const result = buildPattern(
      'elbow',
      input({ circumference: 250, bend: 180, radius: 120, sections: 2 }),
    );
    expect(result).toMatchObject({ ok: false, field: 'sections' });
    if (!result.ok) expect(result.message).toContain('at least 3 sections');
  });

  it('gives neighbouring curved horn sections joint edges of one length', () => {
    const dims = { base: 200, tip: 20, length: 300, bend: 120, sections: 6 };
    [0, 6].forEach(thicknessMm => {
      const pattern = build('curved-horn', input(dims, { thicknessMm }));
      expect(pattern.pieces).toHaveLength(6);
      const curves = (key: string) =>
        pattern.pieces.map(piece =>
          piece.edges
            .filter(edge => edge.keys.includes(key))
            .map(edge => pathLength(edge.points)),
        );
      const joints = curves('joint');
      joints.slice(0, -1).forEach((joint, index) => {
        const narrowEnd = joint[joint.length - 1];
        const nextWideEnd = joints[index + 1][0];
        expect(narrowEnd).toBeCloseTo(nextWideEnd, 6);
      });
    });
  });

  it('opens a curved horn to the base and narrows it to the tip', () => {
    const pattern = build(
      'curved-horn',
      input({ base: 200, tip: 20, length: 300, bend: 90, sections: 6 }),
    );
    expect(edgeLength(pattern, 'base', 0)).toBeCloseTo(200, 2);
    expect(edgeLength(pattern, 'tip', 5)).toBeCloseTo(20, 2);
  });

  it('refuses a curved horn that curls tighter than it is wide', () => {
    const result = buildPattern(
      'curved-horn',
      input({ base: 400, tip: 20, length: 120, bend: 270, sections: 8 }),
    );
    expect(result).toMatchObject({ ok: false, field: 'bend' });
  });

  it('refuses a curved horn whose tip is not narrower than its base', () => {
    const result = buildPattern(
      'curved-horn',
      input({ base: 100, tip: 100, length: 300, bend: 90, sections: 6 }),
    );
    expect(result).toMatchObject({ ok: false, field: 'tip' });
  });

  it('gives a cone wall an arc as long as the base circumference', () => {
    const pattern = build('cone', input({ circumference: 220, height: 150 }));
    expect(edgeLength(pattern, 'circumference')).toBeCloseTo(220, 0);
  });

  it('gives a truncated cone arcs matching both circumferences', () => {
    const pattern = build(
      'truncated-cone',
      input({ top: 260, bottom: 320, height: 180 }),
    );
    expect(edgeLength(pattern, 'bottom')).toBeCloseTo(320, 0);
    expect(edgeLength(pattern, 'top')).toBeCloseTo(260, 0);
    expect(edgeLength(pattern, 'seam')).toBeCloseTo(
      Math.hypot((320 - 260) / (2 * Math.PI), 180),
      6,
    );
  });

  it('refuses a truncated cone with equal ends', () => {
    const result = buildPattern(
      'truncated-cone',
      input({ top: 300, bottom: 300, height: 100 }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.field).toBe('top');
  });

  it('makes sphere gores that add up to the circumference', () => {
    const pattern = build('sphere', input({ circumference: 400, gores: 8 }));
    const { width, height } = bounds(pattern.pieces[0].outline);
    expect(width * 8).toBeCloseTo(400, 6);
    expect(height).toBeCloseTo(200, 6);
    expect(pattern.pieces[0].cut).toBe(8);
  });

  it('leaves a head opening at the bottom of a sphere worn as a helmet', () => {
    const helmet = { options: { helmet: true } };
    const pattern = build(
      'sphere',
      input({ circumference: 900, gores: 8, head: 570, ease: 50 }, helmet),
    );
    // Every gore's bottom edge together goes once round the opening.
    expect(edgeLength(pattern, 'head') * 8).toBeCloseTo(620, 0);
    const radius = 900 / (2 * Math.PI);
    const headRadius = 620 / (2 * Math.PI);
    const above = pattern.facts.find(
      fact => fact.label === 'Height above the opening',
    );
    expect(above?.lengths?.[0]).toBeCloseTo(
      radius + Math.sqrt(radius ** 2 - headRadius ** 2),
      6,
    );
    expect(pattern.notes.some(note => note.includes('Pad the inside'))).toBe(
      true,
    );
  });

  it('keeps a sphere closed unless it is worn as a helmet', () => {
    const pattern = build(
      'sphere',
      input({ circumference: 900, gores: 8, head: 570, ease: 50 }),
    );
    expect(Number.isNaN(edgeLength(pattern, 'head'))).toBe(true);
    const { height } = bounds(pattern.pieces[0].outline);
    expect(height).toBeCloseTo(450, 6);
  });

  it('refuses a head opening as wide as the sphere', () => {
    const result = buildPattern(
      'sphere',
      input(
        { circumference: 600, gores: 8, head: 570, ease: 50 },
        { options: { helmet: true } },
      ),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.field).toBe('head');
  });

  it('leaves a head opening at the bottom end of a capsule worn as a helmet', () => {
    const pattern = build(
      'capsule',
      input(
        { circumference: 900, length: 500, gores: 8, head: 570, ease: 30 },
        { options: { helmet: true } },
      ),
    );
    expect(edgeLength(pattern, 'head') * 8).toBeCloseTo(600, 0);
  });

  it('cuts the head opening in a cylinder’s bottom cap and keeps the top closed', () => {
    const pattern = build(
      'cylinder',
      input(
        { circumference: 900, height: 300, head: 570, ease: 50 },
        { options: { ends: true, helmet: true } },
      ),
    );
    const [wrap, top, bottom] = pattern.pieces;
    expect(pattern.pieces.map(piece => [piece.name, piece.cut])).toEqual([
      ['Wrap', 1],
      ['Top cap', 1],
      ['Bottom cap', 1],
    ]);
    expect(top.holes).toEqual([]);
    expect(bottom.holes).toHaveLength(1);
    expect(edgeLength(pattern, 'head', 2)).toBeCloseTo(620, 0);
    // The wrap's ends go to different caps now.
    const wrapJoins = wrap.edges
      .filter(edge => edge.keys.includes('circumference'))
      .map(edge => edge.join);
    expect(wrapJoins).toEqual([top.edges[0].join, bottom.edges[0].join]);
    expect(top.edges[0].join).not.toBe(bottom.edges[0].join);
  });

  it('leaves a head opening uncut while the ends are open', () => {
    const pattern = build(
      'cylinder',
      input(
        { circumference: 900, height: 300, head: 570, ease: 50 },
        { options: { helmet: true } },
      ),
    );
    expect(pattern.pieces).toHaveLength(1);
  });

  it.each([
    ['cylinder', { circumference: 600, height: 300 }],
    ['cone', { circumference: 600, height: 300 }],
    ['truncated-cone', { top: 300, bottom: 600, height: 300 }],
    ['angled-cylinder', { circumference: 600, short: 200, tall: 300 }],
  ] as const)(
    'refuses a %s bottom too small for the head opening',
    (slug, dims) => {
      const result = buildPattern(
        slug,
        input(
          { ...dims, head: 570, ease: 50 },
          { options: { ends: true, helmet: true } },
        ),
      );
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.field).toBe('head');
    },
  );

  it.each([
    ['cone', { circumference: 900, height: 400 }],
    ['truncated-cone', { top: 700, bottom: 900, height: 300 }],
    ['angled-cylinder', { circumference: 900, short: 250, tall: 350 }],
  ] as const)('cuts the head opening in a %s’s bottom', (slug, dims) => {
    const pattern = build(
      slug,
      input(
        { ...dims, head: 570, ease: 50 },
        { options: { ends: true, helmet: true } },
      ),
    );
    const withHole = pattern.pieces.filter(piece => piece.holes.length > 0);
    expect(withHole).toHaveLength(1);
    expect(pattern.facts).toContainEqual({
      label: 'Head opening',
      lengths: [expect.closeTo(620, 6)],
    });
  });

  it('splits a box’s bottom from its lid to cut the head opening in the middle of it', () => {
    const pattern = build(
      'box',
      input(
        { width: 300, depth: 280, height: 300, head: 570, ease: 50 },
        { options: { lid: true, helmet: true } },
      ),
    );
    const names = pattern.pieces.map(piece => [piece.name, piece.cut]);
    expect(names).toEqual([
      ['Front and back', 2],
      ['Sides', 2],
      ['Bottom', 1],
      ['Lid', 1],
    ]);
    const bottom = pattern.pieces[2];
    const piece = bounds(bottom.outline);
    const hole = bounds(bottom.holes[0].outline);
    const middle = (box: ReturnType<typeof bounds>) => [
      box.minX + box.width / 2,
      box.minY + box.height / 2,
    ];
    middle(hole).forEach((at, index) =>
      expect(at).toBeCloseTo(middle(piece)[index], 6),
    );
    expect(edgeLength(pattern, 'head', 2)).toBeCloseTo(620, 0);
  });

  it('cuts a card box net’s head opening in its bottom square', () => {
    const [net] = build(
      'box',
      input(
        { width: 300, depth: 280, height: 300, head: 570, ease: 50 },
        { options: { helmet: true }, material: getMaterial('paper') },
      ),
    ).pieces;
    const hole = bounds(net.holes[0].outline);
    const outline = bounds(net.outline);
    // The net is as tall as the walls round the bottom: height, depth, height.
    expect(hole.minX + hole.width / 2 - outline.minX).toBeCloseTo(300 + 150, 6);
    expect(hole.minY + hole.height / 2 - outline.minY).toBeCloseTo(
      300 + 140,
      6,
    );
  });

  it('refuses a box too narrow for the head opening', () => {
    const result = buildPattern(
      'box',
      input(
        { width: 200, depth: 400, height: 300, head: 570, ease: 50 },
        { options: { helmet: true } },
      ),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.field).toBe('head');
  });

  it('gives a prism worn as a helmet a top cap and a bottom cap with the opening', () => {
    const pattern = build(
      'prism',
      input(
        { sides: 6, face: 200, length: 400, head: 570, ease: 50 },
        { options: { ends: true, helmet: true } },
      ),
    );
    expect(
      pattern.pieces.slice(1).map(piece => [piece.name, piece.holes.length]),
    ).toEqual([
      ['Top cap', 0],
      ['Bottom cap', 1],
    ]);
  });

  it.each([
    [
      'paraboloid-dish',
      { width: 400, depth: 360, height: 300, gores: 8 },
      { ends: true, helmet: true },
    ],
    [
      'ellipsoid',
      { width: 400, depth: 440, height: 480, cut: 400, gores: 8 },
      { open: true, ends: true, helmet: true },
    ],
  ] as const)('cuts the head opening in the %s cap', (slug, dims, options) => {
    const pattern = build(
      slug,
      input({ ...dims, head: 570, ease: 50 }, { options }),
    );
    const cap = pattern.pieces[pattern.pieces.length - 1];
    expect(cap.name).toBe('Cap');
    expect(cap.holes).toHaveLength(1);
    const opening = cap.edges.find(edge => edge.keys.includes('head'));
    expect(opening?.join).toBeUndefined();
    expect(pattern.model).toMatchObject({
      capped: true,
      capHole: 620 / (2 * Math.PI),
    });
  });

  it('refuses a dish rim too narrow for the head opening', () => {
    const result = buildPattern(
      'paraboloid-dish',
      input(
        { width: 400, depth: 200, height: 300, gores: 8, head: 570, ease: 50 },
        { options: { ends: true, helmet: true } },
      ),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.field).toBe('head');
  });

  it('refuses a helmet on an ellipsoid cut open at its full height', () => {
    const result = buildPattern(
      'ellipsoid',
      input(
        {
          width: 400,
          depth: 440,
          height: 480,
          cut: 480,
          gores: 8,
          head: 570,
          ease: 50,
        },
        { options: { open: true, ends: true, helmet: true } },
      ),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.field).toBe('cut');
  });

  it('gives a helmet its opening size and padding note once', () => {
    const pattern = build(
      'cylinder',
      input(
        { circumference: 900, height: 300, head: 570, ease: 50 },
        { options: { ends: true, helmet: true } },
      ),
    );
    expect(
      pattern.facts.filter(fact => fact.label === 'Head opening'),
    ).toHaveLength(1);
    expect(
      pattern.notes.filter(note => note.includes('Pad the inside')),
    ).toHaveLength(1);
  });

  it('makes a hemisphere dome from a height equal to the radius', () => {
    const circumference = 600;
    const radius = circumference / (2 * Math.PI);
    const pattern = build(
      'dome',
      input({ circumference, height: radius, gores: 6 }),
    );
    const { width, height } = bounds(pattern.pieces[0].outline);
    expect(height).toBeCloseTo((Math.PI * radius) / 2, 6);
    expect(width * 6).toBeCloseTo(circumference, 6);
  });

  it('stretches a dome into the same hemisphere when the height is the radius', () => {
    const circumference = 600;
    const radius = circumference / (2 * Math.PI);
    const oval = build(
      'dome',
      input(
        { circumference, height: radius, gores: 6 },
        { choices: { profile: 'stretch' } },
      ),
    );
    const round = build(
      'dome',
      input({ circumference, height: radius, gores: 6 }),
    );
    expect(bounds(oval.pieces[0].outline).height).toBeCloseTo(
      bounds(round.pieces[0].outline).height,
      6,
    );
    expect(bounds(oval.pieces[0].outline).width).toBeCloseTo(
      bounds(round.pieces[0].outline).width,
      6,
    );
  });

  it('runs a stretched dome gore as long as the quarter ellipse', () => {
    const [across, up] = [100, 40];
    const pattern = build(
      'dome',
      input(
        { circumference: 2 * Math.PI * across, height: up, gores: 8 },
        { choices: { profile: 'stretch' } },
      ),
    );
    // Ramanujan's perimeter, a quarter of it, is good to well under 0.01 mm here.
    const h = ((across - up) / (across + up)) ** 2;
    const quarter =
      (Math.PI * (across + up) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)))) /
      4;
    const { width, height } = bounds(pattern.pieces[0].outline);
    expect(height).toBeCloseTo(quarter, 2);
    expect(width * 8).toBeCloseTo(2 * Math.PI * across, 6);
  });

  it('closes a pointed dome gore in a point and opens it to the base', () => {
    const circumference = 600;
    const pattern = build(
      'pointed-dome',
      input({ circumference, height: 160, gores: 8 }),
    );
    const [tip] = pattern.pieces[0].edges[0].points;
    const top = bounds(pattern.pieces[0].outline);
    expect(tip[1]).toBeCloseTo(top.minY, 6);
    expect(top.width * 8).toBeCloseTo(circumference, 6);
  });

  it('carries a foam pointed dome tip on to the axis', () => {
    const pattern = build(
      'pointed-dome',
      input({ circumference: 600, height: 160, gores: 8 }, { thicknessMm: 6 }),
    );
    const outline = pattern.pieces[0].outline;
    const tips = outline.filter(([x]) => {
      const { minX, width } = bounds(outline);
      return Math.abs(x - (minX + width / 2)) < 1e-9;
    });
    expect(tips).toHaveLength(1);
  });

  it('refuses a pointed dome lower than half its width', () => {
    const result = buildPattern(
      'pointed-dome',
      input({ circumference: 600, height: 60, gores: 8 }),
    );
    expect(result).toMatchObject({ ok: false, field: 'height' });
  });

  it('makes capsule gores as long as the straight middle and two half circles', () => {
    const circumference = 200;
    const radius = circumference / (2 * Math.PI);
    const pattern = build(
      'capsule',
      input({ circumference, length: 160, gores: 6 }),
    );
    expect(bounds(pattern.pieces[0].outline).height).toBeCloseTo(
      160 - 2 * radius + Math.PI * radius,
      6,
    );
    const rings = pattern.pieces[0].edges.filter(edge =>
      edge.keys.includes('circumference'),
    );
    expect(rings.map(edge => pathLength(edge.points) * 6)).toEqual([
      expect.closeTo(circumference, 6),
      expect.closeTo(circumference, 6),
    ]);
  });

  it('refuses a capsule no longer than it is wide', () => {
    const result = buildPattern(
      'capsule',
      input({ circumference: 200, length: 60, gores: 6 }),
    );
    expect(result).toMatchObject({ ok: false, field: 'length' });
  });

  const bowedDims = (dims: Partial<Record<string, number>> = {}) => ({
    top: 600,
    middle: 720,
    bottom: 600,
    height: 300,
    gores: 8,
    ...dims,
  });

  /** One half of a bowed side: the arc from an end to the upright middle. */
  const bowLength = (end: number, middle: number, rise: number) => {
    const bow = Math.abs(middle - end) / (2 * Math.PI);
    const radius = (rise ** 2 + bow ** 2) / (2 * bow);
    return radius * Math.asin(rise / radius);
  };

  it('makes bowed cylinder staves as long as the two bowed halves', () => {
    const pattern = build('bowed-cylinder', input(bowedDims()));
    const stave = pattern.pieces[0];
    expect(stave).toMatchObject({ name: 'Stave', cut: 8 });
    expect(bounds(stave.outline).height).toBeCloseTo(
      2 * bowLength(600, 720, 150),
      3,
    );
    // Every edge round the barrel adds up to what was typed for it.
    expect(edgeLength(pattern, 'top') * 8).toBeCloseTo(600, 6);
    expect(edgeLength(pattern, 'middle') * 8).toBeCloseTo(720, 6);
    expect(edgeLength(pattern, 'bottom') * 8).toBeCloseTo(600, 6);
    expect(pattern.notes[0]).toMatch(/^Staves join/);
  });

  it('bows the cylinder in, like a chalice, when the middle is narrower', () => {
    const pattern = build('bowed-cylinder', input(bowedDims({ middle: 300 })));
    const { width } = bounds(pattern.pieces[0].outline);
    expect(width * 8).toBeCloseTo(600, 6);
    expect(edgeLength(pattern, 'middle') * 8).toBeCloseTo(300, 6);
    expect(bounds(pattern.pieces[0].outline).height).toBeCloseTo(
      2 * bowLength(600, 300, 150),
      3,
    );
    const model = pattern.model;
    if (model.kind !== 'lathe') throw new Error('Expected a lathe');
    const narrowest = model.profile.reduce((low, point) =>
      point[0] < low[0] ? point : low,
    );
    expect(narrowest[0] * 2 * Math.PI).toBeCloseTo(300, 6);
    expect(narrowest[1]).toBeCloseTo(150, 6);
  });

  it('makes a bowed cylinder with no bow a straight tube', () => {
    const pattern = build(
      'bowed-cylinder',
      input(bowedDims({ top: 600, middle: 600, bottom: 600 })),
    );
    const { width, height } = bounds(pattern.pieces[0].outline);
    expect(width * 8).toBeCloseTo(600, 6);
    expect(height).toBeCloseTo(300, 6);
  });

  it('keeps a bowed cylinder’s middle halfway up when the ends differ', () => {
    const pattern = build(
      'bowed-cylinder',
      input(bowedDims({ top: 500, bottom: 650 })),
    );
    expect(edgeLength(pattern, 'top') * 8).toBeCloseTo(500, 6);
    expect(edgeLength(pattern, 'bottom') * 8).toBeCloseTo(650, 6);
    expect(bounds(pattern.pieces[0].outline).height).toBeCloseTo(
      bowLength(500, 720, 150) + bowLength(650, 720, 150),
      3,
    );
    const model = pattern.model;
    if (model.kind !== 'lathe') throw new Error('Expected a lathe');
    const widest = model.profile.reduce((high, point) =>
      point[0] > high[0] ? point : high,
    );
    expect(widest[1]).toBeCloseTo(150, 6);
  });

  it('refuses a bow deeper than half the bowed cylinder’s height', () => {
    expect(
      buildPattern(
        'bowed-cylinder',
        input(bowedDims({ middle: 900, height: 30 })),
      ),
    ).toMatchObject({ ok: false, field: 'middle' });
  });

  it('caps a bowed cylinder’s ends: one shape twice when they match', () => {
    const same = build(
      'bowed-cylinder',
      input(bowedDims(), { options: { ends: true } }),
    );
    expect(same.pieces.map(piece => [piece.name, piece.cut])).toEqual([
      ['Stave', 8],
      ['End cap', 2],
    ]);
    const ends = same.pieces[0].edges.filter(edge => edge.join === 2);
    expect(ends.map(edge => edge.keys)).toEqual([['top'], ['bottom']]);

    const apart = build(
      'bowed-cylinder',
      input(bowedDims({ bottom: 650 }), { options: { ends: true } }),
    );
    expect(apart.pieces.map(piece => [piece.name, piece.cut])).toEqual([
      ['Stave', 8],
      ['Top cap', 1],
      ['Bottom cap', 1],
    ]);
    const joinOf = (key: string) =>
      apart.pieces[0].edges.find(edge => edge.keys.includes(key))?.join;
    expect(joinOf('top')).toBe(apart.pieces[1].edges[0].join);
    expect(joinOf('bottom')).toBe(apart.pieces[2].edges[0].join);
    expect(joinOf('top')).not.toBe(joinOf('bottom'));
  });

  it('cuts a foam box as separate faces and a card box as one tabbed net', () => {
    const dims = { width: 120, depth: 50, height: 90 };
    const foam = build('box', input(dims, { options: { lid: true } }));
    expect(foam.pieces.map(piece => piece.cut)).toEqual([2, 2, 2]);
    const card = build(
      'box',
      input(dims, { material: getMaterial('paper'), options: { lid: true } }),
    );
    expect(card.pieces).toHaveLength(1);
    // Only the tab folds are guides; the rest of the outline is cut.
    expect(card.pieces[0].stitch).toBe(false);
    expect(card.pieces[0].cutLine.length).toBeGreaterThan(
      card.pieces[0].outline.length,
    );
  });

  it('builds pyramid faces whose corner edges all match', () => {
    const pattern = build(
      'pyramid',
      input({ width: 80, depth: 60, height: 110 }),
    );
    const corner = Math.hypot(110, 40, 30);
    pattern.pieces.slice(0, 2).forEach(piece => {
      const [left, apex] = piece.outline;
      expect(Math.hypot(apex[0] - left[0], apex[1] - left[1])).toBeCloseTo(
        corner,
        6,
      );
    });
  });

  it('names the field when a count is out of range', () => {
    const result = buildPattern(
      'prism',
      input({ sides: 2, face: 40, length: 100 }),
    );
    expect(result).toMatchObject({ ok: false, field: 'sides' });
  });

  it('cuts tapered prism faces to both face widths and the slanted height', () => {
    const dims = { sides: 6, top: 30, bottom: 40, height: 120 };
    const pattern = build('tapered-prism', input(dims));
    const across = (face: number) => face / Math.tan(Math.PI / 6);
    expect(pattern.pieces[0].cut).toBe(6);
    expect(edgeLength(pattern, 'top')).toBeCloseTo(30, 6);
    expect(edgeLength(pattern, 'bottom')).toBeCloseTo(40, 6);
    expect(bounds(pattern.pieces[0].outline).height).toBeCloseTo(
      Math.hypot(120, (across(40) - across(30)) / 2),
      6,
    );
  });

  it('fans a card tapered prism into one strip with matching seams', () => {
    const dims = { sides: 8, top: 32, bottom: 40, height: 180 };
    const card = build(
      'tapered-prism',
      input(dims, { material: getMaterial('paper') }),
    );
    const strip = card.pieces[0];
    const widths = (key: string) =>
      strip.edges
        .filter(edge => edge.keys.includes(key))
        .map(edge => pathLength(edge.points));
    expect(widths('bottom')).toHaveLength(8);
    widths('bottom').forEach(width => expect(width).toBeCloseTo(40, 6));
    widths('top').forEach(width => expect(width).toBeCloseTo(32, 6));
    const [first, last] = widths('seam');
    expect(first).toBeCloseTo(last, 6);
    // Seven folds between the eight faces, plus the glue tab's own fold.
    expect(strip.folds).toHaveLength(8);
  });

  it('refuses a tapered prism with equal ends', () => {
    const result = buildPattern(
      'tapered-prism',
      input({ sides: 6, top: 40, bottom: 40, height: 100 }),
    );
    expect(result).toMatchObject({ ok: false, field: 'top' });
  });

  it('adds seam allowance outside the outline', () => {
    const pattern = build(
      'cylinder',
      input(
        { circumference: 200, height: 50 },
        { material: getMaterial('fabric'), seamMm: 10 },
      ),
    );
    const { width, height } = bounds(pattern.pieces[0].cutLine);
    expect(width).toBeCloseTo(220, 6);
    expect(height).toBeCloseTo(70, 6);
    expect(pattern.pieces[0].stitch).toBe(true);
  });
});

describe('hornSections', () => {
  // A cone's surface makes the same angle with its axis everywhere.
  const offCone = (
    point: readonly [number, number, number],
    section: ReturnType<typeof hornSections>[number],
    slope: number,
  ) => {
    const toApex = section.apex.map((value, axis) => value - point[axis]);
    const along = toApex.reduce(
      (sum, value, axis) => sum + value * section.axis[axis],
      0,
    );
    return along / Math.hypot(...toApex) - Math.cos(Math.atan(slope));
  };

  it('puts every joint on both neighbouring cones', () => {
    const slope = 0.1;
    const turn = (25 * Math.PI) / 180;
    const sections = hornSections(
      along => 40 - slope * along,
      slope,
      150,
      5,
      turn,
    );
    sections.slice(0, -1).forEach((section, index) => {
      const next = sections[index + 1];
      [0, 1, 2, 3, 4, 5].forEach(step => {
        const angle = (step * Math.PI) / 3;
        const point = hornPoint(section, slope, angle, section.end);
        expect(offCone(point, next, slope)).toBeCloseTo(0, 9);
      });
    });
  });
});

describe('solid models', () => {
  type Vertex = readonly [number, number, number];
  const mean = (points: Array<Vertex>) =>
    [0, 1, 2].map(
      axis =>
        points.reduce((sum, point) => sum + point[axis], 0) / points.length,
    );
  /** Newell's normal: right for any flat polygon, however many corners. */
  const normal = (points: Array<Vertex>) =>
    points.reduce(
      (sum, [x, y, z], index) => {
        const [nx, ny, nz] = points[(index + 1) % points.length];
        return [
          sum[0] + (y - ny) * (z + nz),
          sum[1] + (z - nz) * (x + nx),
          sum[2] + (x - nx) * (y + ny),
        ];
      },
      [0, 0, 0],
    );

  // Convex shapes only: the inside of an elbow's bend faces its middle.
  it.each([
    ['box', { width: 120, depth: 50, height: 90 }, { lid: true }],
    ['pyramid', { width: 80, depth: 60, height: 110 }, { base: true }],
    ['prism', { sides: 6, face: 40, length: 160 }, { ends: true }],
    [
      'bipyramid',
      { sides: 7, width: 60, depth: 45, height: 20, below: 30 },
      { double: true },
    ],
    [
      'bipyramid',
      { sides: 8, width: 60, depth: 45, height: 20, below: 20 },
      { double: false },
    ],
    [
      'brilliant-cut',
      { sides: 7, width: 100, depth: 75, table: 55, height: 20, below: 35 },
      { double: true },
    ],
    [
      'brilliant-cut',
      { sides: 8, width: 100, depth: 75, table: 55, height: 20, below: 35 },
      { double: false },
    ],
    [
      'crystal-point',
      {
        sides: 5,
        width: 50,
        depth: 40,
        length: 120,
        tip: 35,
        topWidth: 30,
        bottomTip: 25,
      },
      { double: true, taper: true },
    ],
    [
      'crystal-point',
      {
        sides: 6,
        width: 50,
        depth: 50,
        length: 120,
        tip: 35,
        topWidth: 50,
        bottomTip: 35,
      },
      { double: false, taper: false },
    ],
    [
      'step-cut',
      {
        steps: 2,
        width: 80,
        depth: 60,
        table: 50,
        height: 20,
        corner: 12,
        below: 30,
      },
      { clipped: true, double: true },
    ],
    [
      'step-cut',
      {
        steps: 3,
        width: 80,
        depth: 60,
        table: 50,
        height: 20,
        corner: 12,
        below: 30,
      },
      { clipped: false, double: false },
    ],
    ['polyhedron-die', { size: 150 }, {}],
    ['polyhedron-die', { size: 150 }, { open: true }],
    [
      'tapered-prism',
      { sides: 8, top: 32, bottom: 40, height: 180 },
      { ends: true },
    ],
    ['angled-cylinder', { circumference: 380, short: 120, tall: 180 }, {}],
    [
      'angled-cylinder',
      { circumference: 380, short: 120, tall: 180 },
      { ends: true },
    ],
  ] as const)('winds every %s face outwards', (slug, dims, options) => {
    const { model } = build(
      slug,
      input({ ...dims }, { options: { ...options } }),
    );
    if (model.kind !== 'solid') throw new Error('Expected a solid model');
    const centre = mean(model.vertices);
    model.faces.forEach(face => {
      const points = face.map(index => model.vertices[index]);
      const [nx, ny, nz] = normal(points);
      const [cx, cy, cz] = mean(points);
      const outwards =
        nx * (cx - centre[0]) + ny * (cy - centre[1]) + nz * (cz - centre[2]);
      expect(outwards).toBeGreaterThan(0);
    });
  });
});

describe('tabs', () => {
  it('makes span tabs their own depth, and edge tabs theirs', () => {
    const tabbed = bounds(withTabs(rect(100, 100), [0], 8, [[2, 3]], 12));
    expect(tabbed.minY).toBeCloseTo(-8, 6);
    expect(tabbed.minY + tabbed.height).toBeCloseTo(112, 6);
  });

  it('spaces a row of tabs evenly, with a gap after each', () => {
    const line = steps(0, 360, 360).map(x => [x, 0] as const);
    const spans = tabRow(line, 0, 360, 36);
    expect(spans).toEqual([0, 2, 4, 6, 8].map(at => [at * 36, at * 36 + 36]));
  });

  it('handles a long edge in one pass', () => {
    const line = steps(0, 200000, 200000).map(x => [x, 0] as const);
    const started = performance.now();
    expect(tabRow(line, 0, 200000, 36).length).toBeGreaterThan(2000);
    expect(performance.now() - started).toBeLessThan(1000);
  });

  it('folds each span tab on the chord it hangs from', () => {
    const pattern = buildPattern(
      'cone-hat',
      input(
        {
          head: 550,
          ease: 20,
          height: 400,
          brimWidth: 150,
          droop: 0,
          brimParts: 1,
        },
        { options: { tabs: true } },
      ),
    );
    if (!pattern.ok) throw new Error(pattern.message);
    pattern.pattern.pieces[0].folds.forEach(fold =>
      expect(fold).toHaveLength(2),
    );
  });
});

describe('arcSamples', () => {
  it('stops at a cap however big the arc', () => {
    expect(arcSamples(1e9, Math.PI * 2)).toBe(20000);
  });
});

describe('walls too low for their thickness', () => {
  it.each([
    ['cone', { circumference: 570, height: 0.001 }],
    ['truncated-cone', { top: 300, bottom: 500, height: 0.001 }],
    [
      'cone-hat',
      {
        head: 550,
        ease: 20,
        height: 0.001,
        brimWidth: 150,
        droop: 0,
        brimParts: 1,
      },
    ],
  ] as const)('refuses a %s far lower than it is thick', (slug, dims) => {
    expect(
      buildPattern(slug, input({ ...dims }, { thicknessMm: 6 })),
    ).toMatchObject({ ok: false, field: 'height' });
  });
});

describe('offsetPolygon', () => {
  it('grows a square evenly on every side', () => {
    const grown = bounds(offsetPolygon(rect(10, 10), 2));
    expect(grown).toEqual({ minX: -2, minY: -2, width: 14, height: 14 });
  });
});

describe('notchAlong', () => {
  // A square's left and bottom edges: halfway lands on the corner sample.
  const square: Polyline = [
    [0, 0],
    [0, 10],
    [10, 10],
    [10, 0],
  ];
  const curve = square.slice(0, 3);

  it('angles a notch on a sample point the same, an ulp either side', () => {
    const under = notchAlong(curve, 0.5 - 1e-15, square);
    const over = notchAlong(curve, 0.5 + 1e-15, square);
    expect(under[1][0]).toBeCloseTo(over[1][0], 9);
    expect(under[1][1]).toBeCloseTo(over[1][1], 9);
  });
});

/** Ramanujan's ellipse perimeter, good to well under 0.01 mm at these sizes. */
const ellipsePerimeter = (a: number, b: number) => {
  const h = ((a - b) / (a + b)) ** 2;
  return Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
};

/** Straight across a gore at its widest, seam to seam at the same height. */
const goreWidth = (piece: ReturnType<typeof build>['pieces'][number]) => {
  const [right, left] = piece.edges.map(edge => edge.points);
  const across = [...left].reverse();
  return Math.max(
    ...right.map(([x, y], index) =>
      Math.hypot(x - across[index][0], y - across[index][1]),
    ),
  );
};

const seamLengths = (pattern: ReturnType<typeof build>) =>
  pattern.pieces.flatMap(piece =>
    piece.edges
      .filter(edge => edge.keys.includes('seam'))
      .map(edge => pathLength(edge.points)),
  );

describe('oval gores', () => {
  const ellipsoid = (
    dims: Record<string, number>,
    overrides: Partial<BuildInput> = {},
  ) => build('ellipsoid', input({ gores: 8, cut: 0, ...dims }, overrides));

  it('makes a round ellipsoid of one gore, the same as a sphere’s', () => {
    const size = 200;
    const pattern = ellipsoid({ width: size, depth: size, height: size });
    const sphere = build(
      'sphere',
      input({ circumference: Math.PI * size, gores: 8 }),
    );
    expect(pattern.pieces).toHaveLength(1);
    expect(pattern.pieces[0].cut).toBe(8);
    const ours = bounds(pattern.pieces[0].outline);
    const theirs = bounds(sphere.pieces[0].outline);
    expect(ours.height).toBeCloseTo(theirs.height, 1);
    expect(ours.width).toBeCloseTo(theirs.width, 1);
  });

  it('keeps the seams at the front and the side at least as long as on the shape', () => {
    const [width, depth, height] = [150, 200, 120];
    const lengths = seamLengths(ellipsoid({ width, depth, height }));
    const front = ellipsePerimeter(depth / 2, height / 2) / 2;
    const side = ellipsePerimeter(width / 2, height / 2) / 2;
    // Like a sphere gore's, the seams run a little long to take up the curve.
    const near = (target: number) =>
      lengths.some(length => length >= target && length < target * 1.08);
    expect(near(front)).toBe(true);
    expect(near(side)).toBe(true);
  });

  it('closes every gore of a whole ellipsoid in a point at both ends', () => {
    const pattern = ellipsoid({ width: 150, depth: 200, height: 120 });
    pattern.pieces.forEach(piece => {
      const [right, left] = piece.edges.map(edge => edge.points);
      expect(right[0][0]).toBeCloseTo(left[left.length - 1][0], 6);
      expect(right[0][1]).toBeCloseTo(left[left.length - 1][1], 6);
      expect(right[right.length - 1][0]).toBeCloseTo(left[0][0], 6);
      expect(right[right.length - 1][1]).toBeCloseTo(left[0][1], 6);
    });
  });

  it('draws a seam the same on both gores that meet at it', () => {
    const pattern = ellipsoid({ width: 150, depth: 200, height: 120 });
    // Seam at the front: A's far seam is B's near one, mirrored.
    const [a, b] = pattern.pieces.map(piece =>
      piece.edges.filter(edge => edge.keys.includes('seam')),
    );
    expect(pathLength(a[1].points)).toBeCloseTo(pathLength(b[0].points), 6);
  });

  it('makes each gore as wide as its share of the widest slice', () => {
    const [width, depth] = [150, 200];
    const pattern = ellipsoid({ width, depth, height: 120 });
    const around = pattern.pieces.reduce(
      (sum, piece) => sum + goreWidth(piece) * piece.cut,
      0,
    );
    expect(around / ellipsePerimeter(width / 2, depth / 2)).toBeCloseTo(1, 2);
  });

  it.each([
    ['seam', 8, [4, 4]],
    ['gore', 8, [2, 4, 2]],
    ['seam', 4, [4]],
    ['gore', 12, [2, 4, 4, 2]],
  ] as const)(
    'with a %s at the front, mirrors %i gores into the fewest shapes',
    (seamAt, gores, cuts) => {
      const pattern = ellipsoid(
        { width: 150, depth: 200, height: 120, gores },
        { choices: { seamAt } },
      );
      expect(pattern.pieces.map(piece => piece.cut)).toEqual(cuts);
    },
  );

  it('draws a gore centred on the front as its own mirror image', () => {
    const pattern = ellipsoid(
      { width: 150, depth: 200, height: 150, cut: 75 },
      { options: { open: true }, choices: { seamAt: 'gore' } },
    );
    const [right, left] = pattern.pieces[0].edges.map(edge => edge.points);
    const across = [...left].reverse();
    const middle = (right[0][0] + across[0][0]) / 2;
    right.forEach(([x, y], index) => {
      expect(x - middle).toBeCloseTo(middle - across[index][0], 6);
      expect(y).toBeCloseTo(across[index][1], 6);
    });
  });

  it('matches every seam where two gores meet, gore at the front too', () => {
    const pattern = ellipsoid(
      { width: 150, depth: 200, height: 150 },
      { choices: { seamAt: 'gore' } },
    );
    // Front, between and side gores, each one's far seam the next one's near.
    const seams = pattern.pieces.map(piece =>
      piece.edges.slice(0, 2).map(edge => pathLength(edge.points)),
    );
    expect(seams[0][1]).toBeCloseTo(seams[1][0], 6);
    expect(seams[1][1]).toBeCloseTo(seams[2][0], 6);
  });

  it('asks for a multiple of 4 gores', () => {
    const result = buildPattern(
      'ellipsoid',
      input({ width: 150, depth: 200, height: 120, cut: 0, gores: 6 }),
    );
    expect(result).toMatchObject({ ok: false, field: 'gores' });
  });

  it('cuts an ellipsoid open with a rim, and caps it on request', () => {
    const open = ellipsoid(
      { width: 150, depth: 200, height: 120, cut: 60 },
      { options: { open: true, ends: true } },
    );
    expect(open.pieces[0].edges.some(edge => edge.keys.includes('cut'))).toBe(
      true,
    );
    const cap = open.pieces[open.pieces.length - 1];
    expect(cap.name).toBe('Cap');
    const { width, height } = bounds(cap.outline);
    expect(width).toBeCloseTo(150, 0);
    expect(height).toBeCloseTo(200, 0);
  });

  it('refuses a cut taller than the ellipsoid', () => {
    const result = buildPattern(
      'ellipsoid',
      input(
        { width: 150, depth: 200, height: 120, cut: 130, gores: 8 },
        { options: { open: true } },
      ),
    );
    expect(result).toMatchObject({ ok: false, field: 'cut' });
  });

  it('draws foam at the middle of the material, inside the outside size', () => {
    const [width, depth] = [150, 200];
    const pattern = ellipsoid(
      { width, depth, height: 120 },
      { thicknessMm: 6 },
    );
    const around = pattern.pieces.reduce(
      (sum, piece) => sum + goreWidth(piece) * piece.cut,
      0,
    );
    expect(around / ellipsePerimeter(width / 2 - 3, depth / 2 - 3)).toBeCloseTo(
      1,
      2,
    );
  });

  it('refuses material too thick for the shape', () => {
    const result = buildPattern(
      'paraboloid-dish',
      input({ width: 20, depth: 20, height: 5, gores: 8 }, { thicknessMm: 6 }),
    );
    expect(result).toMatchObject({ ok: false, field: 'thickness' });
  });

  it('closes a dish at the bottom and leaves its rim open', () => {
    const [width, depth, height] = [160, 140, 70];
    const pattern = build(
      'paraboloid-dish',
      input({ width, depth, height, gores: 8 }),
    );
    const piece = pattern.pieces[0];
    const rim = piece.edges.find(edge => edge.keys.includes('width'));
    expect(rim).toBeDefined();
    // A paraboloid's meridian from the pole to the rim, x = r·s, y = h·s².
    const meridian = (r: number) => {
      const n = 4000;
      return Array.from({ length: n }, (_, i) => {
        const [s1, s2] = [i / n, (i + 1) / n];
        return Math.hypot(r * (s2 - s1), height * (s2 ** 2 - s1 ** 2));
      }).reduce((a, b) => a + b, 0);
    };
    const lengths = seamLengths(pattern);
    const near = (target: number) =>
      lengths.some(length => length >= target && length < target * 1.08);
    expect(near(meridian(depth / 2))).toBe(true);
    expect(near(meridian(width / 2))).toBe(true);
  });
});
