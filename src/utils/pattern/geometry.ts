import type {
  FaceMark,
  Hole,
  PatternEdge,
  Piece,
  Point,
  Polyline,
} from './types';

export const range = (count: number) =>
  Array.from({ length: count }, (_, index) => index);

/** Evenly spaced values from start to end inclusive. */
export const steps = (start: number, end: number, count: number) =>
  range(count + 1).map(index => start + ((end - start) * index) / count);

/**
 * Points on a circle around (0, 0), with angle 0 straight up and angles
 * growing clockwise, so an arc centred on 0 bows upwards on the page.
 */
export const arc = (
  radius: number,
  from: number,
  to: number,
  count: number,
): Polyline =>
  steps(from, to, count).map(
    angle => [radius * Math.sin(angle), -radius * Math.cos(angle)] as const,
  );

/** Past this, a curve is far bigger than anything the generator lets through. */
const MAX_ARC_SAMPLES = 20000;

/**
 * The longest a drawn line may be: twice the five metre cap on what's typed,
 * so a value that passes the field checks can't run the geometry away.
 */
export const MAX_DRAWN_MM = 10000;

/** Enough samples that a curve's chords stay within a fraction of a mm. */
export const arcSamples = (radius: number, sweep: number) =>
  Math.min(
    MAX_ARC_SAMPLES,
    Math.max(8, Math.ceil((Math.abs(sweep) * radius) / 2)),
  );

export const signedArea = (polygon: Polyline) =>
  polygon.reduce((sum, [x1, y1], index) => {
    const [x2, y2] = polygon[(index + 1) % polygon.length];
    return sum + x1 * y2 - x2 * y1;
  }, 0) / 2;

const sub = ([ax, ay]: Point, [bx, by]: Point): Point => [ax - bx, ay - by];
const add = ([ax, ay]: Point, [bx, by]: Point): Point => [ax + bx, ay + by];
const scale = ([x, y]: Point, factor: number): Point => [
  x * factor,
  y * factor,
];
const lengthOf = ([x, y]: Point) => Math.hypot(x, y);
const normalise = (vector: Point) => scale(vector, 1 / (lengthOf(vector) || 1));

const dedupe = (polygon: Polyline) =>
  polygon.filter(
    (point, index) =>
      lengthOf(sub(point, polygon[(index + 1) % polygon.length])) > 1e-6,
  );

/** The normal of segment a→b that points out of a polygon of this winding. */
const outwardNormal = (a: Point, b: Point, winding: number): Point => {
  const [dx, dy] = normalise(sub(b, a));
  return winding > 0 ? [dy, -dx] : [-dy, dx];
};

/**
 * Grows a closed polygon by distance, mitring gentle corners and bevelling
 * sharp ones (a gore's tip) so the allowance never spikes out.
 */
export const offsetPolygon = (polygon: Polyline, distance: number) => {
  if (distance === 0) return polygon;
  const points = dedupe(polygon);
  const winding = Math.sign(signedArea(points));
  return points.flatMap((point, index) => {
    const previous = points[(index - 1 + points.length) % points.length];
    const next = points[(index + 1) % points.length];
    const before = outwardNormal(previous, point, winding);
    const after = outwardNormal(point, next, winding);
    const bisector = normalise(add(before, after));
    const cosHalf = bisector[0] * before[0] + bisector[1] * before[1];
    if (cosHalf < 0.5)
      return [
        add(point, scale(before, distance)),
        add(point, scale(after, distance)),
      ];
    return [add(point, scale(bisector, distance / cosHalf))];
  });
};

/**
 * A convex polygon with each edge moved in by its own distance (or all by
 * one), its corners where the moved edges cross; undefined when an edge
 * would vanish or turn inside out.
 */
export const insetPolygon = (
  polygon: Polyline,
  insets: number | Array<number>,
): Polyline | undefined => {
  const count = polygon.length;
  const winding = Math.sign(signedArea(polygon));
  const lines = polygon.map((point, index) => {
    const direction = normalise(sub(polygon[(index + 1) % count], point));
    const by = typeof insets === 'number' ? insets : insets[index];
    // The inward normal is the outward one turned round.
    const inward = scale(
      outwardNormal(point, polygon[(index + 1) % count], winding),
      -1,
    );
    return { direction, at: add(point, scale(inward, by)) };
  });
  const corners = lines.map((line, index) => {
    const before = lines[(index - 1 + count) % count];
    const cross =
      before.direction[0] * line.direction[1] -
      before.direction[1] * line.direction[0];
    const [dx, dy] = sub(line.at, before.at);
    const t = (dx * line.direction[1] - dy * line.direction[0]) / cross;
    return add(before.at, scale(before.direction, t));
  });
  const kept = lines.every((line, index) => {
    const [ex, ey] = sub(corners[(index + 1) % count], corners[index]);
    return ex * line.direction[0] + ey * line.direction[1] > 1e-6;
  });
  return kept ? corners : undefined;
};

/** The steepest a tab's sides taper, from the edge, in radians: 45°. */
const TAB_TAPER = Math.PI / 4;

/** How much of a tight corner's opening a tab's side may use. */
const TAB_OPENING_SHARE = 0.75;

/**
 * How steeply a tab's side may leave the corner at `from`, along the run
 * towards `to`: 45°, or less where the outline's next edge, from `from` to
 * `beside`, bends out over the tab and leaves a narrower gap, as between
 * faces of a net. Either way the side stays clear of the edge beside it.
 */
const taperAt = (from: Point, to: Point, beside: Point, winding: number) => {
  const along = normalise(sub(to, from));
  const other = normalise(sub(beside, from));
  const out = outwardNormal(from, to, winding);
  // An edge bending inwards leaves the whole outside clear.
  if (other[0] * out[0] + other[1] * out[1] <= 0) return TAB_TAPER;
  const opening = Math.acos(
    Math.max(-1, Math.min(1, other[0] * along[0] + other[1] * along[1])),
  );
  return Math.min(TAB_TAPER, opening * TAB_OPENING_SHARE);
};

/**
 * The two outer corners of a tab on the run from a to b, its sides leaving
 * each end at 45°, or less in a corner too tight for that (see `taperAt`).
 * Its sides take no more than two thirds of the run between them.
 */
const tabCorners = (
  a: Point,
  b: Point,
  depth: number,
  winding: number,
  [beforeA, afterB]: readonly [Point, Point],
) => {
  const along = sub(b, a);
  const atA = 1 / Math.tan(taperAt(a, b, beforeA, winding));
  const atB = 1 / Math.tan(taperAt(b, a, afterB, -winding));
  const tabDepth = Math.min(depth, ((2 / 3) * lengthOf(along)) / (atA + atB));
  const direction = normalise(along);
  const out = scale(outwardNormal(a, b, winding), tabDepth);
  return [
    add(add(a, scale(direction, tabDepth * atA)), out),
    add(add(b, scale(direction, -tabDepth * atB)), out),
  ];
};

/**
 * A run of a polygon's vertices, from one index to a later one, that carries
 * one tab across its chord: a curve too finely sampled for a tab per edge.
 */
export type TabSpan = readonly [number, number];

/**
 * Inserts a glue tab on each listed edge (vertex index to the next vertex),
 * and one across each span, which can be deeper. The tab tapers at 45°, or
 * less in a corner too tight for that, and never takes more than a third of
 * a short edge at 45°.
 */
export const withTabs = (
  polygon: Polyline,
  edgeIndices: Array<number>,
  depth: number,
  spans: Array<TabSpan> = [],
  spanDepth = depth,
) => {
  const winding = Math.sign(signedArea(polygon));
  const count = polygon.length;
  const at = (index: number) => polygon[(index + count) % count];
  return polygon.flatMap((point, index) => {
    if (spans.some(([from, to]) => index > from && index < to)) return [];
    const span = spans.find(([from]) => from === index);
    if (span)
      return [
        point,
        ...tabCorners(point, at(span[1]), spanDepth, winding, [
          at(index - 1),
          at(span[1] + 1),
        ]),
      ];
    if (!edgeIndices.includes(index)) return [point];
    return [
      point,
      ...tabCorners(point, at(index + 1), depth, winding, [
        at(index - 1),
        at(index + 2),
      ]),
    ];
  });
};

/**
 * Every other stretch of about `spanMm` along the outline from one vertex
 * index to a later one, as tab spans: a row of tabs with gaps between them,
 * so they fold round a curve without overlapping.
 */
export const tabRow = (
  polygon: Polyline,
  from: number,
  to: number,
  spanMm: number,
): Array<TabSpan> => {
  const run = polygon.slice(from, to + 1);
  const distances = run.reduce<Array<number>>((sums, point, index) => {
    sums.push(
      index === 0 ? 0 : sums[index - 1] + lengthOf(sub(point, run[index - 1])),
    );
    return sums;
  }, []);
  const total = distances[distances.length - 1];
  const count = Math.max(2, Math.round(total / spanMm));
  const step = total / count;
  // Each sample belongs to the mark it rounds to; keep the closest per mark.
  const closest = distances.reduce((best, distance, index) => {
    const mark = Math.round(distance / step);
    const held = best.get(mark);
    if (
      held === undefined ||
      Math.abs(distance - mark * step) < Math.abs(distances[held] - mark * step)
    )
      best.set(mark, index);
    return best;
  }, new Map<number, number>());
  const marks = [...closest.values()];
  return marks
    .slice(0, -1)
    .map((mark, index): TabSpan => [from + mark, from + marks[index + 1]])
    .filter((_, index) => index % 2 === 0);
};

/** The edges of a polygon that get tabs, as their two end points. */
export const edgeSegments = (polygon: Polyline, edgeIndices: Array<number>) =>
  edgeIndices.map(index => [
    polygon[index],
    polygon[(index + 1) % polygon.length],
  ]);

const NOTCH_MM = 4;

/** A short tick crossing into the piece at a fraction along a segment. */
export const notch = (
  a: Point,
  b: Point,
  at: number,
  polygon: Polyline,
): Polyline => {
  const winding = Math.sign(signedArea(polygon));
  const base = add(a, scale(sub(b, a), at));
  const inward = scale(outwardNormal(a, b, winding), -NOTCH_MM);
  return [base, add(base, inward)];
};

/** A notch at a fraction along a sampled curve, measured by arc length. */
export const notchAlong = (
  curve: Polyline,
  at: number,
  polygon: Polyline,
): Polyline => {
  const lengths = curve
    .slice(1)
    .map((point, index) => lengthOf(sub(point, curve[index])));
  const target = lengths.reduce((sum, value) => sum + value, 0) * at;
  const { index, before } = lengths.reduce(
    (found, value, segment) =>
      found.index === -1 && found.before + value >= target
        ? { index: segment, before: found.before }
        : found.index === -1
          ? { index: -1, before: found.before + value }
          : found,
    { index: -1, before: 0 },
  );
  const found = Math.max(0, index === -1 ? lengths.length - 1 : index);
  const raw = (target - before) / (lengths[found] || 1);
  // A target on a sample point always takes the segment after it: which
  // side the sum lands on differs by an ulp between JS engines, and the
  // notch's angle follows the segment, so SSR and hydration would disagree.
  const onVertex = 1 - raw < 1e-9 && found < lengths.length - 1;
  const segment = onVertex ? found + 1 : found;
  const local = onVertex ? 0 : raw;
  return notch(
    curve[segment],
    curve[segment + 1],
    Math.min(1, Math.max(0, local)),
    polygon,
  );
};

export const bounds = (points: Polyline) => {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  return {
    minX,
    minY,
    width: Math.max(...xs) - minX,
    height: Math.max(...ys) - minY,
  };
};

export const shift = (points: Polyline, dx: number, dy: number): Polyline =>
  points.map(([x, y]) => [x + dx, y + dy] as const);

export const rotate = (points: Polyline, angle: number): Polyline =>
  points.map(
    ([x, y]) =>
      [
        x * Math.cos(angle) - y * Math.sin(angle),
        x * Math.sin(angle) + y * Math.cos(angle),
      ] as const,
  );

/** A rectangle from (0, 0), clockwise on the page from the top-left corner. */
export const rect = (width: number, height: number): Polyline => [
  [0, 0],
  [width, 0],
  [width, height],
  [0, height],
];

/** The vertices of a regular polygon with this side length, flat side down. */
export const regularPolygon = (sides: number, side: number): Polyline => {
  const radius = side / (2 * Math.sin(Math.PI / sides));
  return range(sides).map(index => {
    const angle = Math.PI + (Math.PI / sides) * (2 * index + 1);
    return [radius * Math.sin(angle), -radius * Math.cos(angle)] as const;
  });
};

interface PieceInput {
  id: string;
  name: string;
  cut: number;
  flipped?: number;
  outline: Polyline;
  edges: Array<PatternEdge>;
  folds?: Array<Polyline>;
  notches?: Array<Polyline>;
  tabs?: Array<number>;
  /** Runs of the outline that each carry one tab, such as a row along a curve. */
  tabSpans?: Array<TabSpan>;
  tabDepth?: number;
  /** How deep the span tabs are, when not the same as the edge tabs. */
  tabSpanDepth?: number;
  seamMm: number;
  /** Openings inside the outline, as their finished edges. */
  holes?: Array<Polyline>;
  /**
   * Where the label goes, when the middle of the piece's box isn't on the
   * piece, as with a ring. Exports that print text at one point use it.
   */
  label?: Point;
  faceMarks?: Array<FaceMark>;
}

/**
 * Moves every point of a piece the same way, so a new field on Piece is
 * placed or turned with the rest by adding it here once.
 */
export const mapPiece = (
  piece: Piece,
  move: (points: Polyline) => Polyline,
): Piece => {
  const [label] = move([piece.label]);
  return {
    ...piece,
    outline: move(piece.outline),
    cutLine: move(piece.cutLine),
    holes: piece.holes.map(hole => ({
      outline: move(hole.outline),
      cutLine: move(hole.cutLine),
    })),
    edges: piece.edges.map(edge => ({ ...edge, points: move(edge.points) })),
    folds: piece.folds.map(move),
    notches: piece.notches.map(move),
    label,
    ...(piece.faceMarks
      ? {
          faceMarks: piece.faceMarks.map(mark => ({
            ...mark,
            at: move([mark.at])[0],
          })),
        }
      : {}),
  };
};

/**
 * Finishes a piece: adds tabs and seam allowance to get the cut line, then
 * moves everything so the cut line's top-left corner sits at (0, 0).
 */
export const makePiece = ({
  id,
  name,
  cut,
  flipped,
  outline,
  edges,
  folds = [],
  notches = [],
  tabs = [],
  tabSpans = [],
  tabDepth = 8,
  tabSpanDepth = tabDepth,
  seamMm,
  holes = [],
  label,
  faceMarks,
}: PieceInput): Piece => {
  const tabbed =
    tabs.length > 0 || tabSpans.length > 0
      ? withTabs(outline, tabs, tabDepth, tabSpans, tabSpanDepth)
      : outline;
  const cutLine = offsetPolygon(tabbed, seamMm);
  const { minX, minY } = bounds(cutLine);
  const inner = bounds(outline);
  return mapPiece(
    {
      id,
      name,
      cut,
      ...(flipped ? { flipped } : {}),
      outline,
      cutLine,
      holes: holes.map((hole): Hole => ({
        outline: hole,
        // The allowance goes into the opening, so it shrinks.
        cutLine: offsetPolygon(hole, -seamMm),
      })),
      // Card tabs fold on their own lines; the rest of the outline is a cut.
      stitch: seamMm > 0,
      edges,
      folds: [
        ...folds,
        ...edgeSegments(outline, tabs),
        ...tabSpans.map(([start, end]) => [outline[start], outline[end]]),
      ],
      notches,
      label: label ?? [
        inner.minX + inner.width / 2,
        inner.minY + inner.height / 2,
      ],
      ...(faceMarks && faceMarks.length > 0 ? { faceMarks } : {}),
    },
    points => shift(points, -minX, -minY),
  );
};

/** A closed circle around (0, 0), its first point not repeated at the end. */
export const circle = (radius: number): Polyline =>
  arc(radius, 0, TAU, arcSamples(radius, TAU)).slice(0, -1);

export const pieceSize = (piece: Piece) => bounds(piece.cutLine);

export const ID_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** Hands out piece letters in the order the pieces are listed. */
export const letter = (index: number) => ID_LETTERS[index] ?? `P${index + 1}`;

export const TAU = Math.PI * 2;

export const radiusOf = (circumference: number) => circumference / TAU;

export const degrees = (radians: number) => (radians * 180) / Math.PI;

/** A horizontal ring of the 3D model, closed back on its first point. */
export const ring = (
  radius: number,
  y: number,
  count = 96,
): Array<readonly [number, number, number]> =>
  steps(0, TAU, count).map(
    angle => [radius * Math.sin(angle), y, radius * Math.cos(angle)] as const,
  );
