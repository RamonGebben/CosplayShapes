import {
  HELMET_NOTE,
  openingFact,
  openingFits,
  openingTooWide,
} from './helmet';
import {
  TAU,
  arcSamples,
  circle,
  letter,
  makePiece,
  notchAlong,
  range,
  steps,
} from './geometry';
import type {
  BuildInput,
  BuildResult,
  Fact,
  ModelLine,
  Piece,
  Point,
  Polyline,
} from './types';

/**
 * A shape that is oval from above: every horizontal slice is the same
 * ellipse, scaled. `level` gives, for t from 0 at the pole to 1 at the other
 * end, how big that slice is (0 at the pole, 1 at the widest) and how far it
 * sits from the pole along the axis, in mm.
 */
export interface OvalBody {
  /** Half the width, side to side, at the widest slice. */
  across: number;
  /** Half the depth, front to back, at the widest slice. */
  deep: number;
  level: (t: number) => readonly [scale: number, fromPole: number];
  /** Rough length of a seam, to choose how finely to sample it. */
  seamLength: number;
}

type Vec3 = readonly [number, number, number];

/** Which way the gores sit at the front: a seam, or a whole gore. */
export type SeamAt = 'seam' | 'gore';

const SAMPLE_MM = 3;
const MIN_LEVELS = 24;
const ON_AXIS_MM = 1e-6;

/** Running totals, each including its own value. */
const cumulative = (values: Array<number>) =>
  values.reduce<Array<number>>((sums, value, index) => {
    sums.push(index === 0 ? value : sums[index - 1] + value);
    return sums;
  }, []);

/** Plan angle to point, with angle 0 at the side and π/2 at the front. */
const planPoint = (across: number, deep: number, angle: number) =>
  [across * Math.cos(angle), deep * Math.sin(angle)] as const;

const TABLE_STEPS = 4096;

/**
 * Arc length round the ellipse from the front, tabulated so it can be turned
 * back into an angle. The gores are spaced evenly along it.
 */
const perimeterTable = (across: number, deep: number) => {
  const angles = steps(Math.PI / 2, Math.PI / 2 + TAU, TABLE_STEPS);
  const lengths = cumulative(
    angles.map((angle, index) => {
      if (index === 0) return 0;
      const [x1, z1] = planPoint(across, deep, angles[index - 1]);
      const [x2, z2] = planPoint(across, deep, angle);
      return Math.hypot(x2 - x1, z2 - z1);
    }),
  );
  const perimeter = lengths[lengths.length - 1];
  /** The plan angle a distance round from the front, wrapping. */
  const angleAt = (distance: number) => {
    const wrapped = ((distance % perimeter) + perimeter) % perimeter;
    const index = Math.min(
      TABLE_STEPS - 1,
      lengths.findIndex(length => length >= wrapped) - 1,
    );
    const from = Math.max(0, index);
    const span = lengths[from + 1] - lengths[from] || 1;
    const fraction = (wrapped - lengths[from]) / span;
    return angles[from] + (angles[from + 1] - angles[from]) * fraction;
  };
  return { perimeter, angleAt };
};

/**
 * Where the gores' seams fall, as distances round from the front. A seam at
 * the front puts one there; a gore at the front centres one there instead.
 * Either way the count is a multiple of 4, so the layout mirrors both ways.
 */
export const seamPositions = (perimeter: number, gores: number, at: SeamAt) => {
  const width = perimeter / gores;
  const start = at === 'seam' ? 0 : -width / 2;
  return range(gores).map(index => start + index * width);
};

/**
 * Folds a position round the perimeter into the quarter from the front to
 * the side, so gores that mirror each other land on the same value.
 */
const folded = (distance: number, perimeter: number) => {
  const wrapped = ((distance % perimeter) + perimeter) % perimeter;
  const half = wrapped > perimeter / 2 ? perimeter - wrapped : wrapped;
  return half > perimeter / 4 ? perimeter / 2 - half : half;
};

interface UniqueGore {
  /** Seam to seam, as distances round from the front. */
  from: number;
  to: number;
  /** How many gores round the shape share this shape, mirrored or not. */
  count: number;
}

/**
 * The gores worth drawing: one of each that mirroring doesn't already give,
 * taken from the quarter between the front and the side.
 */
export const uniqueGores = (
  perimeter: number,
  gores: number,
  at: SeamAt,
  round: boolean,
): Array<UniqueGore> => {
  const width = perimeter / gores;
  const seams = seamPositions(perimeter, gores, at);
  // Mirror images fold onto the same spot; allow for rounding in the sum.
  const tolerance = width * 1e-6;
  const all = seams
    .map(from => ({
      from,
      to: from + width,
      // Round from above, every gore is the same.
      spot: round ? 0 : folded(from + width / 2, perimeter),
    }))
    .sort((a, b) => a.spot - b.spot);
  const groups = all.reduce<Array<typeof all>>((found, gore) => {
    const last = found[found.length - 1];
    if (last && Math.abs(last[0].spot - gore.spot) < tolerance) last.push(gore);
    else found.push([gore]);
    return found;
  }, []);
  return groups.map(group => {
    // The one in the front-to-side quarter, its centre at or past the front.
    const pick =
      group.find(gore => {
        const centre = (gore.from + gore.to) / 2;
        return centre >= -tolerance && centre <= perimeter / 4 + tolerance;
      }) ?? group[0];
    return { from: pick.from, to: pick.to, count: group.length };
  });
};

const surfacePoint = (body: OvalBody, t: number, angle: number): Vec3 => {
  const [scale, fromPole] = body.level(t);
  const [x, z] = planPoint(body.across * scale, body.deep * scale, angle);
  return [x, -fromPole, z];
};

const distance3 = (a: Vec3, b: Vec3) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export interface OvalGore {
  right: Polyline;
  left: Polyline;
  outline: Polyline;
  /** The longer seam, pole to end. */
  length: number;
  widest: number;
}

/** Where two circles meet, on the side `towards` points to. */
const meet = (
  a: Point,
  ra: number,
  b: Point,
  rb: number,
  towards: Point,
): Point => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const gap = Math.hypot(dx, dy);
  if (gap < ON_AXIS_MM) return [a[0] + towards[0] * ra, a[1] + towards[1] * ra];
  const along = (ra ** 2 - rb ** 2 + gap ** 2) / (2 * gap);
  // Rounding can leave circles that only just touch a hair apart.
  const out = Math.sqrt(Math.max(0, ra ** 2 - along ** 2));
  const ux = dx / gap;
  const uy = dy / gap;
  const side = -uy * towards[0] + ux * towards[1] >= 0 ? 1 : -1;
  return [
    a[0] + ux * along - side * uy * out,
    a[1] + uy * along + side * ux * out,
  ];
};

const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];

const rotate = ([x, y]: Point, angle: number): Point => [
  x * Math.cos(angle) - y * Math.sin(angle),
  x * Math.sin(angle) + y * Math.cos(angle),
];

/** The angle from u round to v, positive turning towards the page's down. */
const turnFrom = (u: Point, v: Point) =>
  Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]);

interface Band {
  right: Point;
  left: Point;
}

const TURN_LIMIT = 0.8;
const TURN_TOLERANCE = 1e-10;

/**
 * The next band of a gore below this one. Both seams step down by exactly
 * their length and the band ends exactly its width across; that leaves one
 * free choice, how far the band turns, which is solved so the two seams lean
 * away from the classic sphere gore by equal and opposite amounts. Neither
 * seam is favoured, a gore that mirrors itself comes out mirrored, and equal
 * seams on a round shape give the classic gore exactly.
 */
const nextBand = (
  before: Band,
  toLeft: number,
  toRight: number,
  width: number,
  widening: { left: number; right: number },
): Band => {
  const span = sub(before.right, before.left);
  const spanLength = Math.hypot(...span);
  const across: Point = [span[0] / spanLength, span[1] / spanLength];
  const place = (turn: number): Band & { lean: number } => {
    const next = rotate(across, turn);
    const down: Point = [-next[1], next[0]];
    const left = meet(
      before.left,
      toLeft,
      [before.right[0] - next[0] * width, before.right[1] - next[1] * width],
      toRight,
      down,
    );
    const right: Point = [left[0] + next[0] * width, left[1] + next[1] * width];
    // The classic gore's seams leave the slice at a right angle, opened out
    // by the widening.
    const leftLean =
      turnFrom(across, sub(left, before.left)) - (Math.PI / 2 + widening.left);
    const rightLean =
      turnFrom(across, sub(right, before.right)) -
      (Math.PI / 2 - widening.right);
    return { left, right, lean: leftLean + rightLean };
  };
  const solve = (low: number, high: number, depth: number): number => {
    const middle = (low + high) / 2;
    if (depth === 0 || high - low < TURN_TOLERANCE) return middle;
    const lowLean = place(low).lean;
    const middleLean = place(middle).lean;
    return Math.sign(lowLean) === Math.sign(middleLean)
      ? solve(middle, high, depth - 1)
      : solve(low, middle, depth - 1);
  };
  const ends = [place(-TURN_LIMIT).lean, place(TURN_LIMIT).lean];
  const turn =
    Math.sign(ends[0]) === Math.sign(ends[1])
      ? 0
      : solve(-TURN_LIMIT, TURN_LIMIT, 60);
  const { left, right } = place(turn);
  return { left, right };
};

/**
 * Flattens one gore, band by band from the pole. Each band keeps the gore as
 * wide as its share of that slice, and each seam as long as the classic
 * sphere gore makes it: the seam's own length on the shape, lengthened by the
 * change in width. Both gores at a seam use the same numbers, so their seams
 * match exactly. Where its two seams differ in length, as on an oval, the
 * gore curves towards the shorter one; see nextBand.
 */
export const flattenGore = (
  body: OvalBody,
  gore: { from: number; to: number },
  angleAt: (distance: number) => number,
): OvalGore => {
  const levels = Math.max(MIN_LEVELS, Math.ceil(body.seamLength / SAMPLE_MM));
  const ts = steps(0, 1, levels);
  // Across a slice, every gore spans the same share of the perimeter.
  const halfWidthAtFull = (gore.to - gore.from) / 2;
  const halves = ts.map(t => halfWidthAtFull * body.level(t)[0]);
  const rightAngle = angleAt(gore.from);
  const leftAngle = angleAt(gore.to);

  const seamSteps = (angle: number) => {
    const points = ts.map(t => surfacePoint(body, t, angle));
    return points.map((point, index) =>
      index === 0 ? 0 : distance3(points[index - 1], point),
    );
  };
  const rightSteps = seamSteps(rightAngle);
  const leftSteps = seamSteps(leftAngle);
  const flatStep = (seam: Array<number>, index: number) =>
    Math.hypot(seam[index], halves[index] - halves[index - 1]);
  const bands = ts.reduce<Array<Band>>((done, _, index) => {
    const width = 2 * halves[index];
    if (index === 0) {
      done.push({ right: [halves[0], 0], left: [-halves[0], 0] });
      return done;
    }
    const before = done[index - 1];
    const toRight = flatStep(rightSteps, index);
    const toLeft = flatStep(leftSteps, index);
    const span = sub(before.right, before.left);
    const spanLength = Math.hypot(...span);
    // Leaving a pole, the band is the triangle from that point.
    if (spanLength < ON_AXIS_MM) {
      const x = (toRight ** 2 - toLeft ** 2 + width ** 2) / (2 * width || 1);
      const y = Math.sqrt(Math.max(0, toRight ** 2 - x ** 2));
      const [px, py] = before.right;
      done.push({ right: [px + x, py + y], left: [px + x - width, py + y] });
      return done;
    }
    const across: Point = [span[0] / spanLength, span[1] / spanLength];
    const down: Point = [-across[1], across[0]];
    // Closing on a pole, both seams meet at one point below.
    if (width < ON_AXIS_MM) {
      const tip = meet(before.left, toLeft, before.right, toRight, down);
      done.push({ right: tip, left: tip });
      return done;
    }
    const widening = (seam: Array<number>) =>
      Math.atan2(halves[index] - halves[index - 1], seam[index]);
    const { right, left } = nextBand(before, toLeft, toRight, width, {
      left: widening(leftSteps),
      right: widening(rightSteps),
    });
    done.push({ right, left });
    return done;
  }, []);
  const right = bands.map(band => band.right);
  const leftDown = bands.map(band => band.left);
  const left = [...leftDown].reverse();
  const last = right.length - 1;
  const closesAtTop = halves[0] < ON_AXIS_MM;
  const closesAtBottom = halves[last] < ON_AXIS_MM;
  const outline = [
    ...right,
    ...left.slice(closesAtBottom ? 1 : 0, closesAtTop ? -1 : undefined),
  ];
  const seamLength = (seam: Array<number>) =>
    seam.slice(1).reduce((sum, _, index) => sum + flatStep(seam, index + 1), 0);
  return {
    right,
    left,
    outline,
    length: Math.max(seamLength(rightSteps), seamLength(leftSteps)),
    widest: 2 * Math.max(...halves),
  };
};

const MODEL_AROUND = 96;
const MODEL_LEVELS = 48;

/** The shape's surface as rings of points, pole first. */
const surfaceRows = (body: OvalBody, flip: boolean) =>
  steps(0, 1, MODEL_LEVELS).map(t =>
    range(MODEL_AROUND).map(index => {
      // Mirroring upside down turns the winding, so run round the other way.
      const angle = ((flip ? -1 : 1) * TAU * index) / MODEL_AROUND;
      const [x, y, z] = surfacePoint(body, t, angle);
      return [x, flip ? -y : y, z] as Vec3;
    }),
  );

const flipY = (points: Array<Vec3>, flip: boolean) =>
  flip ? points.map(([x, y, z]) => [x, -y, z] as Vec3) : points;

/** A horizontal oval ring of the model, closed on its first point. */
const ovalRing = (body: OvalBody, t: number, flip: boolean) =>
  flipY(
    steps(0, TAU, MODEL_AROUND).map(angle => surfacePoint(body, t, angle)),
    flip,
  );

const seamLine = (body: OvalBody, angle: number, flip: boolean) =>
  flipY(
    steps(0, 1, MODEL_LEVELS).map(t => surfacePoint(body, t, angle)),
    flip,
  );

/** A flat oval, its outline starting at the side so quarters fall on axes. */
const ovalOutline = (across: number, deep: number): Polyline => {
  const count = arcSamples(Math.max(across, deep), TAU);
  return range(count).map(index => {
    const [x, z] = planPoint(across, deep, (TAU * index) / count);
    return [x, -z] as const;
  });
};

export interface OvalSpec {
  /** The outside of the finished shape, as the maker measured it. */
  outside: OvalBody;
  /** The middle of the material, where the pattern is drawn. */
  middle: OvalBody;
  /** The inside of the material, for caps that sit inside the wall. */
  inside: OvalBody;
  gores: number;
  seamAt: SeamAt;
  /** Pole at the top (a dome) or at the bottom (a dish). */
  poleAtTop: boolean;
  /** The open end's keys, when the shape doesn't close at both poles. */
  rimKeys?: Array<string>;
  /** Add a flat oval cap on the open end. */
  cap: boolean;
  /** The radius of a head opening in the middle of the cap. */
  hole?: number;
  /** Keys for an extra ring across the model, such as the widest slice. */
  across?: { t: number; keys: Array<string> };
  facts: (widest: number, length: number) => Array<Fact>;
}

const SEAM_KEYS = ['seam', 'height'];

/** Width and depth closer than this count as round. */
const ROUND_MM = 1e-6;

const FLIP_NOTE =
  'Cut the flipped copies with the pattern turned over, so they mirror the others round the shape.';

/** The gored pattern and model of an oval shape. */
export const ovalPattern = (input: BuildInput, spec: OvalSpec): BuildResult => {
  const { middle, outside, gores, seamAt, poleAtTop, rimKeys } = spec;
  const { perimeter, angleAt } = perimeterTable(middle.across, middle.deep);
  const round = Math.abs(middle.across - middle.deep) < ROUND_MM;
  const unique = uniqueGores(perimeter, gores, seamAt, round);
  const flat = unique.map(gore => flattenGore(middle, gore, angleAt));
  // Seams are numbered from the front round to the side; a seam and its
  // mirror images share a number. Round from above, every seam is alike.
  const tolerance = (perimeter / gores) * 1e-6;
  const spots = seamPositions(perimeter, gores, seamAt)
    .map(at => folded(at, perimeter))
    .sort((a, b) => a - b)
    .reduce<Array<number>>(
      (found, spot) =>
        found.length > 0 && spot - found[found.length - 1] < tolerance
          ? found
          : [...found, spot],
      [],
    );
  const seamJoin = (at: number) =>
    round
      ? 1
      : 1 +
        spots.findIndex(
          spot => Math.abs(spot - folded(at, perimeter)) < tolerance,
        );
  const rimJoin = (round ? 1 : spots.length) + 1;
  const capJoin = spec.cap && rimKeys ? { join: rimJoin } : {};
  const pieces: Array<Piece> = flat.map((gore, index) => {
    const { right, left, outline } = gore;
    const open = rimKeys !== undefined;
    const { from, to, count } = unique[index];
    return makePiece({
      id: letter(index),
      name: unique.length === 1 ? 'Gore' : `Gore ${letter(index)}`,
      cut: count,
      // Off the axes, half the copies sit mirrored round the shape.
      ...(!round && count > 2 ? { flipped: count / 2 } : {}),
      outline,
      edges: [
        { keys: SEAM_KEYS, points: right, join: seamJoin(from) },
        { keys: SEAM_KEYS, points: left, join: seamJoin(to) },
        ...(open
          ? [
              {
                keys: rimKeys,
                points: [right[right.length - 1], left[0]] as Polyline,
                ...capJoin,
              },
            ]
          : []),
      ],
      notches: [
        notchAlong(right, 0.5, outline),
        notchAlong(left, 0.5, outline),
      ],
      seamMm: input.seamMm,
    });
  });
  const rimT = 1;
  const capBody = input.material.join === 'butt' ? spec.inside : middle;
  const [capScale] = capBody.level(rimT);
  const capped = spec.cap && rimKeys !== undefined;
  const hole = capped ? spec.hole : undefined;
  if (
    hole !== undefined &&
    !openingFits(hole, Math.min(capBody.across, capBody.deep) * capScale)
  )
    return openingTooWide('rim');
  const capPiece = (): Array<Piece> => {
    if (!capped) return [];
    const outline = ovalOutline(
      capBody.across * capScale,
      capBody.deep * capScale,
    );
    const closed = [...outline, outline[0]];
    const holeLoop = hole === undefined ? undefined : circle(hole);
    return [
      makePiece({
        id: letter(pieces.length),
        name: 'Cap',
        cut: 1,
        outline,
        holes: holeLoop ? [holeLoop] : [],
        edges: [
          { keys: rimKeys, points: closed, ...capJoin, hub: true },
          ...(holeLoop
            ? [{ keys: ['head'], points: [...holeLoop, holeLoop[0]] }]
            : []),
        ],
        notches: [0, 0.25, 0.5, 0.75].map(at =>
          notchAlong(closed, at, outline),
        ),
        seamMm: input.seamMm,
      }),
    ];
  };
  const flip = !poleAtTop;
  const outsideTable = perimeterTable(outside.across, outside.deep);
  const seamAngles = seamPositions(outsideTable.perimeter, gores, seamAt).map(
    outsideTable.angleAt,
  );
  const rimRing = ovalRing(outside, rimT, flip);
  const lines: Array<ModelLine> = [
    ...(rimKeys ? [{ keys: rimKeys, points: rimRing }] : []),
    ...(hole === undefined
      ? []
      : [
          {
            keys: ['head'],
            points: rimRing.map(([x, y, z]) => {
              const out = Math.hypot(x, z);
              return [(x / out) * hole, y, (z / out) * hole] as Vec3;
            }),
          },
        ]),
    ...(spec.across
      ? [
          {
            keys: spec.across.keys,
            points: ovalRing(outside, spec.across.t, flip),
          },
        ]
      : []),
    ...seamAngles.map(angle => ({
      keys: SEAM_KEYS,
      points: seamLine(outside, angle, flip),
    })),
  ];
  // A gore off the axes has a mirror image round the shape.
  const mirrored = !round && unique.some(gore => gore.count > 2);
  const widest = Math.max(...flat.map(gore => gore.widest));
  const length = Math.max(...flat.map(gore => gore.length));
  return {
    ok: true,
    pattern: {
      pieces: [...pieces, ...capPiece()],
      facts: [
        ...spec.facts(widest, length),
        ...(hole === undefined ? [] : [openingFact(hole)]),
      ],
      notes: [
        ...(mirrored ? [FLIP_NOTE] : []),
        ...(hole === undefined ? [] : [HELMET_NOTE]),
      ],
      model: {
        kind: 'surface',
        rows: surfaceRows(outside, flip),
        capped,
        ...(hole === undefined ? {} : { capHole: hole }),
        lines,
      },
    },
  };
};

/** The body moved `inset` mm inwards all round, along the axis too. */
export type BodyAt = (inset: number) => OvalBody;

const QUARTER = Math.PI / 2;

/**
 * An ellipsoid from its top pole down to `cut` below it. `inset` moves the
 * surface inwards, for the middle or inside of the material.
 */
export const ellipsoidBody =
  (width: number, depth: number, height: number, cut: number): BodyAt =>
  inset => {
    const across = width / 2 - inset;
    const deep = depth / 2 - inset;
    const up = height / 2 - inset;
    // The cut stays the same distance below the top of the outside.
    const cutBelowPole = Math.min(cut - inset, 2 * up);
    const end = Math.acos(Math.max(-1, Math.min(1, 1 - cutBelowPole / up)));
    return {
      across,
      deep,
      level: t => {
        const angle = end * t;
        return [Math.sin(angle), up * (1 - Math.cos(angle))];
      },
      seamLength: Math.max(across, deep, up) * end,
    };
  };

/** How far down the outside the widest slice of an ellipsoid sits, as t. */
export const ellipsoidEquator = (height: number, cut: number) => {
  const up = height / 2;
  const end = Math.acos(Math.max(-1, Math.min(1, 1 - cut / up)));
  return end > QUARTER ? QUARTER / end : undefined;
};

/**
 * A paraboloid dish from its bottom pole up to the rim `height` above it.
 * Moving it inwards narrows the rim and lifts the bottom by `inset`.
 */
export const dishBody =
  (width: number, depth: number, height: number): BodyAt =>
  inset => {
    const across = width / 2 - inset;
    const deep = depth / 2 - inset;
    const tall = height - inset;
    return {
      across,
      deep,
      // Stepping by the scale rather than the height keeps samples even at the pole.
      level: t => [t, tall * t * t],
      seamLength: tall + Math.max(across, deep),
    };
  };
