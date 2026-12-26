import type { Piece, Point, Polyline } from '~/utils/pattern';

/**
 * A join's mark on one edge: its number, drawn in a small circle. Both edges
 * of a join carry the same number, so matching numbers go together.
 */
export interface EdgeMark {
  join: number;
  /** The middle of the circle, in the piece's own millimetres. */
  at: Point;
  /** Which way the edge lies from the circle, as a unit vector. */
  toward: Point;
}

/** The bubble's tail, as a share of the circle's radius. */
export const TAIL = 0.7;

/** Half the angle where the tail leaves the circle. */
const TAIL_SPREAD = (40 * Math.PI) / 180;

const round = (value: number) => Math.round(value * 1000) / 1000;

/**
 * A mark's outline as an SVG path: a circle with a short pointed tail
 * reaching towards its edge, like a speech bubble. Draw it filled and
 * stroked, then the number on top.
 */
export const bubblePath = (
  [cx, cy]: Point,
  [tx, ty]: Point,
  radius: number,
) => {
  const heading = Math.atan2(ty, tx);
  const rim = (angle: number) =>
    [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)].map(round);
  const [ax, ay] = rim(heading + TAIL_SPREAD);
  const [bx, by] = rim(heading - TAIL_SPREAD);
  const reach = radius * (1 + TAIL);
  const tip = [cx + tx * reach, cy + ty * reach].map(round);
  // The long way round from one side of the tail to the other.
  return `M${ax} ${ay}A${round(radius)} ${round(radius)} 0 1 1 ${bx} ${by}L${tip[0]} ${tip[1]}Z`;
};

/** How far along an edge the mark sits: clear of the notches at quarters. */
const ALONG = 0.375;

/** How far inside the edge the middle of the mark sits, in mm. */
export const MARK_INSET_MM = 3.5;

const listNames = (ids: Array<string>) =>
  ids.length <= 1
    ? (ids[0] ?? '')
    : `${ids.slice(0, -1).join(', ')} and ${ids[ids.length - 1]}`;

/** The pieces carrying each join number, in the order the pattern lists them. */
const joinMembers = (pieces: Array<Piece>) =>
  pieces.reduce<Map<number, Array<string>>>((found, piece) => {
    piece.edges.forEach(({ join }) => {
      if (join === undefined) return;
      const ids = found.get(join) ?? [];
      if (!ids.includes(piece.id)) found.set(join, [...ids, piece.id]);
    });
    return found;
  }, new Map());

/** The pieces with a hub edge at this join: a cap every other edge meets. */
const hubsOf = (pieces: Array<Piece>, join: number) =>
  pieces
    .filter(piece =>
      piece.edges.some(edge => edge.join === join && edge.hub === true),
    )
    .map(piece => piece.id);

const lengthOf = ([x, y]: Point) => Math.hypot(x, y);

const curveLength = (curve: Polyline) =>
  curve
    .slice(1)
    .reduce(
      (sum, point, index) =>
        sum +
        lengthOf([point[0] - curve[index][0], point[1] - curve[index][1]]),
      0,
    );

/** The point and direction a fraction of the way along a polyline. */
const along = (curve: Polyline, at: number) => {
  const segments = curve.slice(1).map((point, index) => ({
    from: curve[index],
    to: point,
    length: lengthOf([point[0] - curve[index][0], point[1] - curve[index][1]]),
  }));
  const target = curveLength(curve) * at;
  const { found, before } = segments.reduce(
    (state, segment, index) =>
      state.found === -1 && state.before + segment.length >= target
        ? { found: index, before: state.before }
        : state.found === -1
          ? { found: -1, before: state.before + segment.length }
          : state,
    { found: -1, before: 0 },
  );
  const segment = segments[Math.max(0, found)];
  const t = (target - before) / (segment.length || 1);
  const direction: Point = [
    (segment.to[0] - segment.from[0]) / (segment.length || 1),
    (segment.to[1] - segment.from[1]) / (segment.length || 1),
  ];
  return {
    point: [
      segment.from[0] + (segment.to[0] - segment.from[0]) * t,
      segment.from[1] + (segment.to[1] - segment.from[1]) * t,
    ] as Point,
    direction,
  };
};

/** Whether a point lies inside a polygon, by counting edge crossings. */
export const inside = ([x, y]: Point, polygon: Polyline) =>
  polygon.reduce((within, [x1, y1], index) => {
    const [x2, y2] = polygon[(index + 1) % polygon.length];
    const crosses =
      y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1;
    return crosses ? !within : within;
  }, false);

/** Whether a point lies on a piece: inside its outline and out of its holes. */
const onPiece = (point: Point, piece: Piece) =>
  inside(point, piece.outline) &&
  !piece.holes.some(hole => inside(point, hole.outline));

/**
 * A point `inset` mm inside a piece from a fraction along one of its edges,
 * and which way the edge lies from it.
 */
const besideEdge = (
  piece: Piece,
  points: Polyline,
  at: number,
  inset: number,
) => {
  const { point, direction } = along(points, at);
  const normal: Point = [-direction[1], direction[0]];
  const probe = (side: number, by: number): Point => [
    point[0] + normal[0] * side * by,
    point[1] + normal[1] * side * by,
  ];
  // On a piece narrower than the inset, neither side lands on it: come in
  // closer to the edge rather than set the mark off the piece.
  const fit = [inset, inset / 2, inset / 4]
    .flatMap(by => [1, -1].map(side => ({ side, by })))
    .find(({ side, by }) => onPiece(probe(side, by), piece)) ?? {
    side: -1,
    by: inset,
  };
  return {
    at: probe(fit.side, fit.by),
    toward: [-normal[0] * fit.side, -normal[1] * fit.side] as Point,
  };
};

/**
 * The marks for every joining edge of a piece, set `inset` mm inside the
 * edge with their tails pointing back at it.
 */
export const edgeMarks = (
  piece: Piece,
  inset = MARK_INSET_MM,
): Array<EdgeMark> =>
  piece.edges.flatMap(edge => {
    if (edge.join === undefined || edge.points.length < 2) return [];
    return [
      { join: edge.join, ...besideEdge(piece, edge.points, ALONG, inset) },
    ];
  });

/** A bevel's angle beside its edge, as printed on the piece. */
export interface BevelMark {
  text: string;
  /** The middle of the text, in the piece's own millimetres. */
  at: Point;
}

/** Past the middle notch from the join mark, on an edge long enough. */
const BEVEL_ALONG = 1 - ALONG;

/** Under half a degree an edge is cut straight down, so it gets no angle. */
const STRAIGHT_DEGREES = 0.5;

/**
 * "45°" to slope in under the piece, "-45°" to slope out past its cut line.
 * A plain hyphen, which every PDF font can print.
 */
export const bevelText = (degrees: number) => `${Math.round(degrees)}°`;

/**
 * The bevel angle for every bevelled edge of a piece, `inset` mm inside it.
 * It's placed from where the edge's join mark lands, `markInset` in as
 * edgeMarks sets it: past the middle notch from the mark, at least
 * `clearance` mm along from it; on an edge too short for that, straight in
 * behind the mark, so the two never print on top of each other.
 */
export const edgeBevels = (
  piece: Piece,
  inset = MARK_INSET_MM,
  clearance = 2 * MARK_INSET_MM,
  markInset = inset,
): Array<BevelMark> =>
  piece.edges.flatMap(edge => {
    if (
      edge.bevel === undefined ||
      Math.abs(edge.bevel) < STRAIGHT_DEGREES ||
      edge.points.length < 2
    )
      return [];
    const text = bevelText(edge.bevel);
    const past = () => besideEdge(piece, edge.points, BEVEL_ALONG, inset).at;
    if (curveLength(edge.points) * (BEVEL_ALONG - ALONG) >= clearance)
      return [{ text, at: past() }];
    const mark = besideEdge(piece, edge.points, ALONG, markInset);
    const behind: Point = [
      mark.at[0] - mark.toward[0] * clearance,
      mark.at[1] - mark.toward[1] * clearance,
    ];
    return [{ text, at: onPiece(behind, piece) ? behind : past() }];
  });

/** What a piece's label says about how many to cut, and how many flipped. */
export const cutText = (piece: Piece) =>
  piece.flipped
    ? `Cut ${piece.cut - piece.flipped} + ${piece.flipped} flipped`
    : `Cut ${piece.cut}`;

const copies = (pieces: Array<Piece>, id: string) =>
  pieces.find(piece => piece.id === id)?.cut ?? 1;

type Step =
  | { kind: 'close'; closes: Array<{ id: string; join: number }> }
  | { kind: 'line'; text: string };

/**
 * The order to put the pieces together, a line per join in the order the
 * joins are numbered. Pieces that each close on themselves share one line,
 * so a many-sectioned horn doesn't fill the page.
 */
export const assemblySteps = (pieces: Array<Piece>): Array<string> =>
  [...joinMembers(pieces).entries()]
    .sort(([a], [b]) => a - b)
    .reduce<Array<Step>>((steps, [join, members]) => {
      // A hub, such as a cap, is joined to everything else at once.
      const hubs = hubsOf(pieces, join);
      const ids = [...hubs, ...members.filter(id => !hubs.includes(id))];
      const [id] = ids;
      if (ids.length === 1 && copies(pieces, id) === 1) {
        const last = steps[steps.length - 1];
        if (last?.kind === 'close') {
          last.closes.push({ id, join });
          return steps;
        }
        return [...steps, { kind: 'close', closes: [{ id, join }] }];
      }
      const text =
        ids.length > 1
          ? `Join ${id} to ${listNames(ids.slice(1))} along the edges marked ${join}.`
          : `Join the ${id} pieces to each other along the edges marked ${join}.`;
      return [...steps, { kind: 'line', text }];
    }, [])
    .map(step => {
      if (step.kind === 'line') return step.text;
      const [only] = step.closes;
      return step.closes.length === 1
        ? `Close ${only.id} on itself along the edges marked ${only.join}.`
        : `Close each piece on itself along its own marked edges: ${step.closes
            .map(({ id, join }) => `${id} along ${join}`)
            .join(', ')}.`;
    });
