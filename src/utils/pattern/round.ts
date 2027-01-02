import {
  TAU,
  arc,
  MAX_DRAWN_MM,
  arcSamples,
  bounds,
  circle,
  degrees,
  letter,
  makePiece,
  notch,
  notchAlong,
  radiusOf,
  range,
  rect,
  ring,
  steps,
} from './geometry';
import {
  HELMET_NOTE,
  headRadiusOf,
  isHelmet,
  openingFact,
  openingFits,
  openingTooWide,
} from './helmet';
import {
  circular,
  elliptical,
  line,
  profileGore,
  type Gore,
  type ProfileSegment,
} from './profile';
import type {
  BuildInput,
  BuildResult,
  Fact,
  ModelLine,
  Piece,
  Polyline,
} from './types';

export const QUARTERS = [0.25, 0.5, 0.75];

export const isTabbed = (input: BuildInput) => input.material.join === 'tabbed';

/** A lathe meridian: the profile swept to one angle around the axis. */
export const meridian = (
  profile: Array<readonly [number, number]>,
  angle: number,
  keys: Array<string>,
): ModelLine => ({
  keys,
  points: profile.map(
    ([radius, y]) =>
      [radius * Math.sin(angle), y, radius * Math.cos(angle)] as const,
  ),
});

/** Closer than this, two ends take one cap shape. */
const SAME_RADIUS_MM = 1e-6;

/** A round cap's radius: foam caps sit inside the wall and keep the inside size. */
export const capRadiusOf = (input: BuildInput, radius: number) =>
  input.material.join === 'butt' ? radius : radius + input.thicknessMm / 2;

/**
 * Round end caps. A cap with a hole is a ring round the head opening, so it
 * never shares a shape with the other end's cap.
 */
export const caps = (
  input: BuildInput,
  radii: Array<{
    radius: number;
    key: string;
    name: string;
    join: number;
    hole?: number;
  }>,
  firstIndex: number,
): Array<Piece> => {
  const merged =
    radii.length === 2 &&
    radii.every(({ hole }) => hole === undefined) &&
    Math.abs(radii[0].radius - radii[1].radius) < SAME_RADIUS_MM;
  const list = merged ? [{ ...radii[0], name: 'End cap' }] : radii;
  return list.map(({ radius, key, name, join, hole }, index) => {
    const outline = circle(capRadiusOf(input, radius));
    const holeLoop = hole === undefined ? undefined : circle(hole);
    return makePiece({
      id: letter(firstIndex + index),
      name,
      cut: merged ? 2 : 1,
      outline,
      holes: holeLoop ? [holeLoop] : [],
      edges: [
        { keys: [key], points: [...outline, outline[0]], join },
        ...(holeLoop
          ? [{ keys: ['head'], points: [...holeLoop, holeLoop[0]] }]
          : []),
      ],
      notches: [0, 0.25, 0.5, 0.75].map(at =>
        notchAlong([...outline, outline[0]], at, outline),
      ),
      seamMm: input.seamMm,
    });
  });
};

/**
 * The head opening in a round bottom cap, when the shape is closed and worn
 * as a helmet: its radius, or an error naming `what` when the cap is too
 * small for it.
 */
export const capOpening = (
  input: BuildInput,
  ends: boolean,
  bottomRadius: number,
  what: string,
): { hole?: number; error?: BuildResult } => {
  if (!ends || !isHelmet(input)) return {};
  const hole = headRadiusOf(input);
  return openingFits(hole, capRadiusOf(input, bottomRadius))
    ? { hole }
    : { error: openingTooWide(what) };
};

/** A lathe profile's closed bottom: from the axis, or from the head opening. */
const closedBottom = (ends: boolean, hole: number | undefined) =>
  ends ? [[hole ?? 0, 0] as const] : [];

/** The head opening's ring on the model, at the bottom. */
const openingLines = (hole: number | undefined): Array<ModelLine> =>
  hole === undefined ? [] : [{ keys: ['head'], points: ring(hole, 0) }];

/** The head opening's fact and the padding note, or nothing. */
const capExtras = (hole: number | undefined) =>
  hole === undefined
    ? { facts: [], notes: [] }
    : { facts: [openingFact(hole)], notes: [HELMET_NOTE] };

/**
 * Splits a straight edge into short spans so card patterns can carry a row of
 * small fold-in tabs along it.
 */
const spans = (from: number, to: number, y: number): Polyline => {
  const count = Math.max(2, Math.round(Math.abs(to - from) / 20));
  return steps(from, to, count).map(x => [x, y] as const);
};

export const cylinder = (input: BuildInput): BuildResult => {
  const { circumference, height } = input.dims;
  const radius = radiusOf(circumference);
  const midRadius = radius + input.thicknessMm / 2;
  const width = TAU * midRadius;
  const ends = Boolean(input.options.ends);
  const { hole, error } = capOpening(input, ends, radius, 'cylinder');
  if (error) return error;
  const tabbedEnds = ends && isTabbed(input);
  const top = tabbedEnds ? spans(0, width, 0) : rect(width, height).slice(0, 2);
  const bottom = tabbedEnds
    ? spans(width, 0, height)
    : rect(width, height).slice(2, 4);
  const outline = [...top, ...bottom];
  const seamTab = top.length - 1;
  const capTabs = tabbedEnds
    ? [
        ...range(top.length - 1).filter(index => index % 2 === 0),
        ...range(bottom.length - 1)
          .filter(index => index % 2 === 0)
          .map(index => top.length + index),
      ]
    : [];
  // Both ends are the same size, so one cap shape, cut twice, closes them,
  // unless the bottom one has a head opening.
  const topJoin = ends ? { join: 2 } : {};
  const bottomJoin = ends ? { join: hole === undefined ? 2 : 3 } : {};
  const wrap = makePiece({
    id: 'A',
    name: 'Wrap',
    cut: 1,
    outline,
    edges: [
      {
        keys: ['circumference'],
        points: [top[0], top[top.length - 1]],
        ...topJoin,
      },
      {
        keys: ['circumference'],
        points: [bottom[0], bottom[bottom.length - 1]],
        ...bottomJoin,
      },
      {
        keys: ['height', 'seam'],
        points: [top[top.length - 1], bottom[0]],
        join: 1,
      },
      {
        keys: ['height', 'seam'],
        points: [bottom[bottom.length - 1], top[0]],
        join: 1,
      },
    ],
    notches: QUARTERS.flatMap(at => [
      notch(top[0], top[top.length - 1], at, outline),
      notch(bottom[0], bottom[bottom.length - 1], at, outline),
    ]),
    tabs: isTabbed(input) ? [seamTab, ...capTabs] : [],
    seamMm: input.seamMm,
  });
  const profile = [
    ...closedBottom(ends, hole),
    [radius, 0] as const,
    [radius, height] as const,
    ...(ends ? [[0, height] as const] : []),
  ];
  return {
    ok: true,
    pattern: {
      pieces: [
        wrap,
        ...(ends
          ? caps(
              input,
              [
                { radius, key: 'circumference', name: 'Top cap', join: 2 },
                {
                  radius,
                  key: 'circumference',
                  name: 'Bottom cap',
                  join: hole === undefined ? 2 : 3,
                  hole,
                },
              ],
              1,
            )
          : []),
      ],
      facts: [
        { label: 'Wrap length', lengths: [width] },
        { label: 'Diameter', lengths: [radius * 2] },
        ...capExtras(hole).facts,
      ],
      notes: capExtras(hole).notes,
      model: {
        kind: 'lathe',
        profile,
        lines: [
          ...openingLines(hole),
          { keys: ['circumference'], points: ring(radius, 0) },
          { keys: ['circumference'], points: ring(radius, height) },
          meridian(
            [
              [radius, 0],
              [radius, height],
            ],
            0,
            ['height', 'seam'],
          ),
        ],
      },
    },
  };
};

/**
 * The flat piece of a cone wall: an annular sector between two radii, centred
 * so its arcs bow upwards. An inner radius of 0 makes the full cone's sector.
 */
export const sector = (outer: number, inner: number, sweep: number) => {
  const outerArc = arc(outer, -sweep / 2, sweep / 2, arcSamples(outer, sweep));
  const innerArc =
    inner > 0
      ? arc(inner, sweep / 2, -sweep / 2, arcSamples(inner, sweep))
      : [[0, 0] as const];
  return { outerArc, innerArc, outline: [...outerArc, ...innerArc] };
};

/** Horizontal shift of a slanted wall moved half the thickness along its normal. */
/**
 * A wall far lower than the material is thick slopes so gently that half the
 * thickness moves it metres out. Past MAX_DRAWN_MM there's nothing to cut.
 */
export const TOO_LOW = {
  ok: false as const,
  field: 'height',
  message:
    "That's too low for the material's thickness. Make it taller, or turn off thickness compensation.",
};

export const wallOffset = (input: BuildInput, slant: number, height: number) =>
  ((input.thicknessMm / 2) * slant) / height;

export const cone = (input: BuildInput): BuildResult => {
  const { circumference, height } = input.dims;
  const radius = radiusOf(circumference);
  const midRadius =
    radius + wallOffset(input, Math.hypot(radius, height), height);
  const midHeight = (midRadius * height) / radius;
  const slant = Math.hypot(midRadius, midHeight);
  if (slant > MAX_DRAWN_MM) return TOO_LOW;
  const sweep = (TAU * midRadius) / slant;
  const { outerArc, outline } = sector(slant, 0, sweep);
  const ends = Boolean(input.options.ends);
  const { hole, error } = capOpening(input, ends, radius, 'base');
  if (error) return error;
  const wall = makePiece({
    id: 'A',
    name: 'Wall',
    cut: 1,
    outline,
    edges: [
      {
        keys: ['circumference'],
        points: outerArc,
        ...(ends ? { join: 2 } : {}),
      },
      {
        keys: ['height', 'seam'],
        points: [outerArc[outerArc.length - 1], [0, 0]],
        join: 1,
      },
      { keys: ['height', 'seam'], points: [[0, 0], outerArc[0]], join: 1 },
    ],
    notches: QUARTERS.map(at => notchAlong(outerArc, at, outline)),
    tabs: isTabbed(input) ? [outerArc.length - 1] : [],
    seamMm: input.seamMm,
  });
  const profile = [
    ...closedBottom(ends, hole),
    [radius, 0] as const,
    [0, height] as const,
  ];
  return {
    ok: true,
    pattern: {
      pieces: [
        wall,
        ...(ends
          ? caps(
              input,
              [
                {
                  radius,
                  key: 'circumference',
                  name: 'Base',
                  join: 2,
                  hole,
                },
              ],
              1,
            )
          : []),
      ],
      facts: [
        { label: 'Seam length', lengths: [slant] },
        { label: 'Arc angle', degrees: degrees(sweep) },
        { label: 'Diameter', lengths: [radius * 2] },
        ...capExtras(hole).facts,
      ],
      notes: capExtras(hole).notes,
      model: {
        kind: 'lathe',
        profile,
        lines: [
          ...openingLines(hole),
          { keys: ['circumference'], points: ring(radius, 0) },
          meridian(
            [
              [radius, 0],
              [0, height],
            ],
            0,
            ['height', 'seam'],
          ),
        ],
      },
    },
  };
};

export const MIN_TAPER_MM = 1;

export const truncatedCone = (input: BuildInput): BuildResult => {
  const { top, bottom, height } = input.dims;
  const topRadius = radiusOf(top);
  const bottomRadius = radiusOf(bottom);
  if (Math.abs(top - bottom) < MIN_TAPER_MM)
    return {
      ok: false,
      field: 'top',
      message:
        'Top and bottom are the same size, so this is a cylinder. Use the Cylinder pattern instead.',
    };
  const wideIsBottom = bottomRadius > topRadius;
  const wide = Math.max(topRadius, bottomRadius);
  const narrow = Math.min(topRadius, bottomRadius);
  const slant = Math.hypot(wide - narrow, height);
  const offset = wallOffset(input, slant, height);
  const midWide = wide + offset;
  const midNarrow = narrow + offset;
  const outer = (midWide * slant) / (midWide - midNarrow);
  const inner = outer - slant;
  if (outer > MAX_DRAWN_MM) return TOO_LOW;
  const sweep = (TAU * midWide) / outer;
  const { outerArc, innerArc, outline } = sector(outer, inner, sweep);
  const wideKey = wideIsBottom ? 'bottom' : 'top';
  const narrowKey = wideIsBottom ? 'top' : 'bottom';
  const ends = Boolean(input.options.ends);
  const { hole, error } = capOpening(input, ends, bottomRadius, 'bottom');
  if (error) return error;
  const joinOf: Record<string, number> = { top: 2, bottom: 3 };
  const wall = makePiece({
    id: 'A',
    name: 'Wall',
    cut: 1,
    outline,
    edges: [
      {
        keys: [wideKey],
        points: outerArc,
        ...(ends ? { join: joinOf[wideKey] } : {}),
      },
      {
        keys: [narrowKey],
        points: innerArc,
        ...(ends ? { join: joinOf[narrowKey] } : {}),
      },
      {
        keys: ['height', 'seam'],
        points: [outerArc[outerArc.length - 1], innerArc[0]],
        join: 1,
      },
      {
        keys: ['height', 'seam'],
        points: [innerArc[innerArc.length - 1], outerArc[0]],
        join: 1,
      },
    ],
    notches: QUARTERS.flatMap(at => [
      notchAlong(outerArc, at, outline),
      notchAlong(innerArc, at, outline),
    ]),
    tabs: isTabbed(input) ? [outerArc.length - 1] : [],
    seamMm: input.seamMm,
  });
  const piece = bounds(wall.outline);
  return {
    ok: true,
    pattern: {
      pieces: [
        wall,
        ...(ends
          ? caps(
              input,
              [
                { radius: topRadius, key: 'top', name: 'Top cap', join: 2 },
                {
                  radius: bottomRadius,
                  key: 'bottom',
                  name: 'Bottom cap',
                  join: 3,
                  hole,
                },
              ],
              1,
            )
          : []),
      ],
      facts: [
        { label: 'Seam length', lengths: [slant] },
        { label: 'Arc angle', degrees: degrees(sweep) },
        { label: 'Outer radius', lengths: [outer] },
        { label: 'Piece size', lengths: [piece.width, piece.height] },
        ...capExtras(hole).facts,
      ],
      notes: capExtras(hole).notes,
      model: {
        kind: 'lathe',
        profile: [
          ...closedBottom(ends, hole),
          [bottomRadius, 0] as const,
          [topRadius, height] as const,
          ...(ends ? [[0, height] as const] : []),
        ],
        lines: [
          ...openingLines(hole),
          { keys: ['bottom'], points: ring(bottomRadius, 0) },
          { keys: ['top'], points: ring(topRadius, height) },
          meridian(
            [
              [bottomRadius, 0],
              [topRadius, height],
            ],
            0,
            ['height', 'seam'],
          ),
        ],
      },
    },
  };
};

interface GoredSpec {
  segments: Array<ProfileSegment>;
  gores: number;
  /** Keys for the seams, which also run the length of the shape. */
  sideKeys: Array<string>;
  /** Keys for the open bottom edge, when the profile doesn't close there. */
  rimKey?: string;
  /** Keys for the open top edge, when the profile doesn't close there. */
  topKey?: string;
  /** Close both open ends with round caps. */
  capped?: boolean;
  /** What the maker calls one panel, when not a gore. */
  pieceName?: string;
  notes?: Array<string>;
  /** Lines across the gore at joins between segments, such as an equator. */
  across?: Array<{ join: number; keys: Array<string> }>;
  /** Notch the seams at every join as well as halfway. */
  notchJoins?: boolean;
  facts: (gore: Gore) => Array<Fact>;
}

/** A gored pattern and its lathe model from a profile drawn top down. */
const goredPattern = (
  input: BuildInput,
  {
    segments,
    gores,
    sideKeys,
    rimKey,
    topKey,
    capped = false,
    pieceName = 'Gore',
    notes = [],
    across = [],
    notchJoins = false,
    facts,
  }: GoredSpec,
): BuildResult => {
  const gore = profileGore(segments, gores, input.thicknessMm);
  const { right, left, outline, length, joins, joinHalfWidths, profile } = gore;
  const bottomEnd = profile[0];
  const topEnd = profile[profile.length - 1];
  const capPieces =
    capped && topKey && rimKey
      ? caps(
          input,
          [
            { radius: topEnd[0], key: topKey, name: 'Top cap', join: 2 },
            { radius: bottomEnd[0], key: rimKey, name: 'Bottom cap', join: 3 },
          ],
          1,
        )
      : [];
  // Ends the same size share one cap, and so one join.
  const capJoin = (piece: Piece | undefined) =>
    piece ? { join: piece.edges[0].join } : {};
  const openEnds = [
    ...(topKey
      ? [
          {
            edge: {
              keys: [topKey],
              points: [left[left.length - 1], right[0]] as Polyline,
              ...capJoin(capPieces[0]),
            },
            at: topEnd,
          },
        ]
      : []),
    ...(rimKey
      ? [
          {
            edge: {
              keys: [rimKey],
              points: [right[right.length - 1], left[0]] as Polyline,
              ...capJoin(capPieces[capPieces.length - 1]),
            },
            at: bottomEnd,
          },
        ]
      : []),
  ];
  const notchAt = [
    0.5,
    ...(notchJoins
      ? joins
          .map(along => along / length)
          .filter(at => Math.abs(at - 0.5) > 0.01)
      : []),
  ];
  const piece = makePiece({
    id: 'A',
    name: pieceName,
    cut: gores,
    outline,
    edges: [
      // Every gore's seams join the next gore's.
      { keys: sideKeys, points: right, join: 1 },
      { keys: sideKeys, points: left, join: 1 },
      ...openEnds.map(({ edge }) => edge),
      ...across.map(({ join, keys }) => ({
        keys,
        points: [
          [joinHalfWidths[join], joins[join]],
          [-joinHalfWidths[join], joins[join]],
        ] as Polyline,
      })),
    ],
    notches: notchAt.flatMap(at => [
      notchAlong(right, at, outline),
      notchAlong(left, at, outline),
    ]),
    seamMm: input.seamMm,
  });
  const insideJoins = segmentJoins(segments);
  return {
    ok: true,
    pattern: {
      pieces: [piece, ...capPieces],
      facts: facts(gore),
      notes,
      model: {
        kind: 'lathe',
        // Capped, the lathe closes across both ends as the caps do.
        profile: capped
          ? [[0, bottomEnd[1]], ...profile, [0, topEnd[1]]]
          : profile,
        lines: [
          ...openEnds.map(({ edge, at }) => ({
            keys: edge.keys,
            points: ring(...at),
          })),
          ...across.map(({ join, keys }) => ({
            keys,
            points: ring(...insideJoins[join]),
          })),
          ...range(gores).map(index =>
            meridian(profile, (TAU * index) / gores, sideKeys),
          ),
        ],
      },
    },
  };
};

/** Where each segment meets the next on the inside profile. */
const segmentJoins = (segments: Array<ProfileSegment>) =>
  segments.slice(0, -1).map(segment => segment.at(1));

const QUARTER = Math.PI / 2;

/**
 * A dome's profile from the top down to its rim at y = 0, the angle its
 * surface leaves the rim at (π/2 is straight down), and how high the dome is
 * above its rim at a given distance from the axis.
 */
export const domeProfile = (
  baseRadius: number,
  height: number,
  stretch: boolean,
): {
  segments: Array<ProfileSegment>;
  rimAngle: number;
  heightAt: (radius: number) => number;
} => {
  if (stretch)
    return {
      segments: [elliptical([0, 0], baseRadius, height, 0, QUARTER)],
      rimAngle: QUARTER,
      heightAt: radius =>
        height * Math.sqrt(Math.max(0, 1 - (radius / baseRadius) ** 2)),
    };
  // A slice off the top of a ball, as low or tall as the height makes it.
  const sphereRadius = (baseRadius ** 2 + height ** 2) / (2 * height);
  const polar = Math.acos((sphereRadius - height) / sphereRadius);
  const centre = [0, height - sphereRadius] as const;
  // Past a hemisphere the equator is the widest point, so make it a sample.
  const segments =
    polar > QUARTER
      ? [
          circular(centre, sphereRadius, 0, QUARTER),
          circular(centre, sphereRadius, QUARTER, polar),
        ]
      : [circular(centre, sphereRadius, 0, polar)];
  return {
    segments,
    rimAngle: polar,
    heightAt: radius => centre[1] + Math.sqrt(sphereRadius ** 2 - radius ** 2),
  };
};

const sliceDome = (input: BuildInput): BuildResult => {
  const { circumference, height, gores } = input.dims;
  const { segments } = domeProfile(radiusOf(circumference), height, false);
  return goredPattern(input, {
    segments,
    gores,
    sideKeys: ['seam', 'height'],
    rimKey: 'circumference',
    facts: ({ length, widest, right }) => [
      { label: 'Gore length', lengths: [length] },
      { label: 'Widest point', lengths: [widest] },
      { label: 'Width at the base', lengths: [right[right.length - 1][0] * 2] },
      { label: 'Height', lengths: [height] },
    ],
  });
};

/** Half a ball stretched or squashed upwards: the sides leave the rim straight up. */
const stretchDome = (input: BuildInput): BuildResult => {
  const { circumference, height, gores } = input.dims;
  const baseRadius = radiusOf(circumference);
  return goredPattern(input, {
    segments: domeProfile(baseRadius, height, true).segments,
    gores,
    sideKeys: ['seam', 'height'],
    rimKey: 'circumference',
    facts: ({ length, widest }) => [
      { label: 'Gore length', lengths: [length] },
      { label: 'Width at the base', lengths: [widest] },
      { label: 'Diameter', lengths: [baseRadius * 2] },
      { label: 'Height', lengths: [height] },
    ],
  });
};

export const dome = (input: BuildInput): BuildResult =>
  input.choices?.profile === 'stretch' ? stretchDome(input) : sliceDome(input);

export const pointedDome = (input: BuildInput): BuildResult => {
  const { circumference, height, gores } = input.dims;
  const baseRadius = radiusOf(circumference);
  if (height < baseRadius)
    return {
      ok: false,
      field: 'height',
      message:
        'A pointed dome is at least half as tall as it is wide. For a lower dome use the Dome and set its height.',
    };
  // A tangent ogive: one arc that leaves the rim straight up and meets the
  // axis in a point.
  const arcRadius = (baseRadius ** 2 + height ** 2) / (2 * baseRadius);
  const tip = Math.atan2(arcRadius - baseRadius, height);
  return goredPattern(input, {
    segments: [circular([baseRadius - arcRadius, 0], arcRadius, tip, QUARTER)],
    gores,
    sideKeys: ['seam', 'height'],
    rimKey: 'circumference',
    facts: ({ length, widest }) => [
      { label: 'Gore length', lengths: [length] },
      { label: 'Width at the base', lengths: [widest] },
      { label: 'Curve radius', lengths: [arcRadius] },
    ],
  });
};

/**
 * Where a ball's lower half ends: at the bottom pole, or worn as a helmet,
 * where the ball is as wide as the head opening. Returns the end angle and,
 * for a helmet, the opening's radius and how far below the ball's centre it
 * sits.
 */
const lowerEnd = (input: BuildInput, radius: number) => {
  if (!isHelmet(input)) return { end: Math.PI };
  const headRadius = headRadiusOf(input);
  return {
    end: Math.PI - Math.asin(Math.min(1, headRadius / radius)),
    headRadius,
    drop: Math.sqrt(Math.max(0, radius ** 2 - headRadius ** 2)),
  };
};

/** A helmet's opening facts and note, or nothing for a closed shape. */
const openingExtras = (
  opening: { headRadius?: number },
  heightAbove: number,
) =>
  opening.headRadius === undefined
    ? { facts: [], notes: [] }
    : {
        facts: [
          openingFact(opening.headRadius),
          { label: 'Height above the opening', lengths: [heightAbove] },
        ],
        notes: [HELMET_NOTE],
      };

export const sphere = (input: BuildInput): BuildResult => {
  const { circumference, gores } = input.dims;
  const radius = radiusOf(circumference);
  const centre = [0, radius] as const;
  const opening = lowerEnd(input, radius);
  if (
    opening.headRadius !== undefined &&
    !openingFits(opening.headRadius, radius)
  )
    return openingTooWide('sphere');
  const extras = openingExtras(opening, radius + (opening.drop ?? 0));
  return goredPattern(input, {
    segments: [
      circular(centre, radius, 0, QUARTER),
      circular(centre, radius, QUARTER, opening.end),
    ],
    gores,
    sideKeys: ['seam'],
    ...(opening.headRadius === undefined ? {} : { rimKey: 'head' }),
    across: [{ join: 0, keys: ['circumference'] }],
    notes: extras.notes,
    facts: ({ length, widest }) => [
      { label: 'Gore length', lengths: [length] },
      { label: 'Widest point', lengths: [widest] },
      { label: 'Diameter', lengths: [radius * 2] },
      ...extras.facts,
    ],
  });
};

export const capsule = (input: BuildInput): BuildResult => {
  const { circumference, length, gores } = input.dims;
  const radius = radiusOf(circumference);
  if (length - radius * 2 < MIN_TAPER_MM)
    return {
      ok: false,
      field: 'length',
      message:
        'The length is no more than the diameter, so this is a sphere. Use the Sphere pattern instead.',
    };
  const opening = lowerEnd(input, radius);
  if (
    opening.headRadius !== undefined &&
    !openingFits(opening.headRadius, radius)
  )
    return openingTooWide('capsule');
  const extras = openingExtras(opening, length - radius + (opening.drop ?? 0));
  const upper = [0, length - radius] as const;
  const lower = [0, radius] as const;
  return goredPattern(input, {
    segments: [
      circular(upper, radius, 0, QUARTER),
      line([radius, length - radius], [radius, radius]),
      circular(lower, radius, QUARTER, opening.end),
    ],
    gores,
    sideKeys: ['seam', 'length'],
    ...(opening.headRadius === undefined ? {} : { rimKey: 'head' }),
    across: [
      { join: 0, keys: ['circumference'] },
      { join: 1, keys: ['circumference'] },
    ],
    notchJoins: true,
    notes: extras.notes,
    facts: gore => [
      { label: 'Gore length', lengths: [gore.length] },
      { label: 'Widest point', lengths: [gore.widest] },
      { label: 'Straight middle', lengths: [length - radius * 2] },
      ...extras.facts,
    ],
  });
};

/** Below this the middle and an end are taken as the same size: no bow. */
const MIN_BOW_MM = 0.01;

/**
 * One half of a bowed cylinder's side, from an end to the middle: an arc of a circle
 * that meets the middle upright, so the two halves join smoothly there. A
 * middle wider than the end bows out, a narrower one bows in. Runs top down.
 */
const bowedHalf = (
  end: readonly [number, number],
  middle: readonly [number, number],
): ProfileSegment => {
  const bow = middle[0] - end[0];
  const rise = end[1] - middle[1];
  if (Math.abs(bow) < MIN_BOW_MM)
    return rise > 0 ? line(end, middle) : line(middle, end);
  const arcRadius = (rise ** 2 + bow ** 2) / (2 * Math.abs(bow));
  // Out or in: the middle sits on the circle's widest or narrowest point,
  // where the angle is a quarter turn either way from straight up.
  const side = Math.sign(bow);
  const centre = [middle[0] - side * arcRadius, middle[1]] as const;
  const atMiddle = side * QUARTER;
  const atEnd = side * (QUARTER - Math.asin(rise / arcRadius));
  return rise > 0
    ? circular(centre, arcRadius, atEnd, atMiddle)
    : circular(centre, arcRadius, atMiddle, atEnd);
};

const STAVE_NOTE =
  'Staves join edge to edge. Line up the middle notches first, then glue out towards each end.';

export const bowedCylinder = (input: BuildInput): BuildResult => {
  const { top, middle, bottom, height, gores } = input.dims;
  const [topRadius, middleRadius, bottomRadius] = [top, middle, bottom].map(
    radiusOf,
  );
  const centre = [middleRadius, height / 2] as const;
  // An arc upright at the middle can only reach an end within half the
  // height of it, across; any further and it would fold back on itself.
  if (
    Math.max(
      Math.abs(middleRadius - topRadius),
      Math.abs(middleRadius - bottomRadius),
    ) >
    height / 2
  )
    return {
      ok: false,
      field: 'middle',
      message:
        'The middle is too far from the ends for this height. Make the bow smaller or the cylinder taller.',
    };
  return goredPattern(input, {
    segments: [
      bowedHalf([topRadius, height], centre),
      bowedHalf([bottomRadius, 0], centre),
    ],
    gores,
    sideKeys: ['seam', 'height'],
    topKey: 'top',
    rimKey: 'bottom',
    capped: Boolean(input.options.ends),
    pieceName: 'Stave',
    notes: [STAVE_NOTE],
    across: [{ join: 0, keys: ['middle'] }],
    facts: ({ length, widest, right }) => [
      { label: 'Stave length', lengths: [length] },
      { label: 'Widest point', lengths: [widest] },
      {
        label: 'Stave ends',
        lengths: [right[0][0] * 2, right[right.length - 1][0] * 2],
      },
    ],
  });
};
