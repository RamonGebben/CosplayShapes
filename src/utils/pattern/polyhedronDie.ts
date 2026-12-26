import {
  facetNet,
  facetPieces,
  type Facet,
  type FacetedSolid,
  type Vertex,
} from './facets';
import { bevelFact } from './gems';
import { range } from './geometry';
import type { BuildInput, BuildResult, Fact, Piece } from './types';

const PHI = (1 + Math.sqrt(5)) / 2;

const dot3 = (a: Vertex, b: Vertex) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a: Vertex, b: Vertex): Vertex => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const scale3 = ([x, y, z]: Vertex, by: number): Vertex => [
  x * by,
  y * by,
  z * by,
];
const unit3 = (a: Vertex): Vertex => scale3(a, 1 / Math.sqrt(dot3(a, a)));
const sub3 = (a: Vertex, b: Vertex): Vertex => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
];

const signs = [-1, 1];

/** The three turns of a point round its axes: (x, y, z), (y, z, x), (z, x, y). */
const cycles = ([x, y, z]: Vertex): Array<Vertex> => [
  [x, y, z],
  [y, z, x],
  [z, x, y],
];

/** A cube's corners and three golden rectangles: a dodecahedron's corners. */
const DODECAHEDRON_CORNERS: Array<Vertex> = [
  ...signs.flatMap(x =>
    signs.flatMap(y => signs.map((z): Vertex => [x, y, z])),
  ),
  ...signs.flatMap(a => signs.flatMap(b => cycles([0, a / PHI, b * PHI]))),
];

/**
 * Three golden rectangles: an icosahedron's corners, and the way each face
 * of the dodecahedron above looks. Each solid's faces look towards the
 * other's corners.
 */
const ICOSAHEDRON_CORNERS: Array<Vertex> = signs.flatMap(a =>
  signs.flatMap(b => cycles([0, a * PHI, b])),
);

/**
 * The D10: a pentagonal trapezohedron, ten kites in two rings of five,
 * offset half a step and meeting in a zigzag round the middle. Its points
 * are 1 above and below the middle and its kites have right angles at their
 * side corners, the proportions ten-sided dice are made in.
 */
const TRAPEZOHEDRON = (() => {
  const step = (2 * Math.PI) / 5;
  const cos = Math.cos(step / 2);
  // How far the rings sit off the middle, so every kite lies flat.
  const ring = (1 - cos) / (1 + cos);
  // How far out they sit, so the side corners are right angles.
  const radius = Math.sqrt((2 * ring * (1 - ring)) / (1 - cos));
  const around = (y: number, turn: number) =>
    range(5).map((k): Vertex => {
      const angle = step * k + turn;
      return [radius * Math.cos(angle), y, radius * Math.sin(angle)];
    });
  const upper = around(ring, 0);
  const lower = around(-ring, step / 2);
  const corners: Array<Vertex> = [[0, 1, 0], [0, -1, 0], ...upper, ...lower];
  // A kite's corners: a point, a ring corner either side, and the far tip.
  const kite = (point: Vertex, side: Vertex, tip: Vertex, other: Vertex) => {
    const normal = unit3(cross3(sub3(side, point), sub3(other, point)));
    const middle = [point, side, tip, other].reduce<Vertex>(
      (sum, corner) => [
        sum[0] + corner[0] / 4,
        sum[1] + corner[1] / 4,
        sum[2] + corner[2] / 4,
      ],
      [0, 0, 0],
    );
    return dot3(normal, middle) < 0 ? scale3(normal, -1) : normal;
  };
  const normals = range(5).flatMap(k => [
    kite(corners[0], upper[k], lower[k], upper[(k + 1) % 5]),
    kite(corners[1], lower[k], upper[(k + 1) % 5], lower[(k + 1) % 5]),
  ]);
  // Its two points, which lie side to side when it stands on a kite.
  return { corners, normals, points: [0, 1] as const };
})();

/**
 * The face counts a die comes in: the D10's kites, and the regular solids
 * whose faces are all the same regular shape.
 */
export type DieFaces = '10' | '12' | '20';

interface SolidSpec {
  corners: Array<Vertex>;
  normals: Array<Vertex>;
  /** Two corners to line up side to side, such as a D10's points. */
  points?: readonly [number, number];
}

const SOLIDS: Record<DieFaces, SolidSpec> = {
  '10': TRAPEZOHEDRON,
  '12': {
    corners: DODECAHEDRON_CORNERS,
    normals: ICOSAHEDRON_CORNERS.map(unit3),
  },
  '20': {
    corners: ICOSAHEDRON_CORNERS,
    normals: DODECAHEDRON_CORNERS.map(unit3),
  },
};

/** Turns `point` round the unit `axis` by `angle` (Rodrigues). */
const rotate = (point: Vertex, axis: Vertex, angle: number): Vertex => {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const across = cross3(axis, point);
  const along = dot3(axis, point) * (1 - cos);
  const turned = (index: 0 | 1 | 2) =>
    point[index] * cos + across[index] * sin + axis[index] * along;
  return [turned(0), turned(1), turned(2)];
};

const SAME = 1e-9;

/**
 * A cycle of corners started at its lowest index. Sorting by angle puts a
 * corner at ±180° first or last depending on rounding, which differs
 * between the server and the browser; the cycle itself doesn't.
 */
const startAtLowest = (cycle: Array<number>) => {
  const start = cycle.indexOf(Math.min(...cycle));
  return [...cycle.slice(start), ...cycle.slice(0, start)];
};

interface Face {
  corners: Array<number>;
  normal: Vertex;
}

/** The corners touching each face, anticlockwise seen from outside. */
const facesOf = (vertices: Array<Vertex>, normals: Array<Vertex>) =>
  normals.map((normal): Face => {
    const reach = vertices.map(vertex => dot3(vertex, normal));
    const furthest = Math.max(...reach);
    const touching = range(vertices.length).filter(
      index => furthest - reach[index] < SAME,
    );
    const across = unit3(
      cross3(normal, Math.abs(normal[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]),
    );
    const up = cross3(normal, across);
    const angleOf = (index: number) =>
      Math.atan2(dot3(vertices[index], up), dot3(vertices[index], across));
    return {
      corners: startAtLowest(touching.sort((a, b) => angleOf(a) - angleOf(b))),
      normal,
    };
  });

interface UnitSolid {
  vertices: Array<Vertex>;
  faces: Array<Face>;
  /** Face to opposite face, for an edge 1 long. */
  across: number;
}

const distance3 = (a: Vertex, b: Vertex) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** A face's longest edge, as its two corners in order. */
const longestEdge = (corners: Array<number>, vertices: Array<Vertex>) =>
  corners
    .map((corner, index) => [corner, corners[(index + 1) % corners.length]])
    .reduce((longest, edge) =>
      distance3(vertices[edge[0]], vertices[edge[1]]) >
      distance3(vertices[longest[0]], vertices[longest[1]]) + SAME
        ? edge
        : longest,
    );

/**
 * A die-shaped solid with its longest edge 1 long, sat on a face with y up
 * and turned so the top face's longest edge runs across the front, the face
 * below it looking straight at the maker; or, given its points, turned so
 * they stick out to the sides, the way a D10 is known.
 */
const uprightSolid = ({ corners, normals, points }: SolidSpec): UnitSolid => {
  const [top] = normals;
  const axis = unit3(cross3(top, [0, 1, 0]));
  const tilt = Math.acos(Math.min(1, top[1]));
  const upright = (point: Vertex) =>
    tilt < SAME ? point : rotate(point, axis, tilt);
  const raised = corners.map(upright);
  const tiltedNormals = normals.map(upright);
  const [from, to] = longestEdge(
    facesOf(raised, tiltedNormals)[0].corners,
    raised,
  );
  const edge = distance3(raised[from], raised[to]);
  const tilted = raised.map(corner => scale3(corner, 1 / edge));
  const [a, b] = [tilted[from], tilted[to]];
  // Turned round the upright so the edge runs side to side, at the front.
  const along = Math.atan2(b[2] - a[2], b[0] - a[0]);
  const frontZ = (angle: number) =>
    -((a[0] + b[0]) / 2) * Math.sin(angle) +
    ((a[2] + b[2]) / 2) * Math.cos(angle);
  const sideways = (() => {
    if (!points) return undefined;
    const [p, q] = points.map(index => tilted[index]);
    return -Math.atan2(p[2] - q[2], p[0] - q[0]);
  })();
  const spin = sideways ?? (frontZ(along) > 0 ? -along : Math.PI - along);
  const turn = (point: Vertex) => rotate(point, [0, 1, 0], -spin);
  const vertices = tilted.map(turn);
  const faces = facesOf(vertices, tiltedNormals.map(turn));
  return {
    vertices,
    faces,
    across: 2 * dot3(vertices[faces[0].corners[0]], faces[0].normal),
  };
};

const UNIT: Record<DieFaces, UnitSolid> = {
  '10': uprightSolid(SOLIDS['10']),
  '12': uprightSolid(SOLIDS['12']),
  '20': uprightSolid(SOLIDS['20']),
};

export const isDieFaces = (value: string | undefined): value is DieFaces =>
  value === '10' || value === '12' || value === '20';

/** A D10 counts from 0, as real ones do; the others from 1. */
export const dieFirstNumber = (faces: DieFaces) => (faces === '10' ? 0 : 1);

/**
 * The longest edge a size gives, measured across faces or along an edge.
 * On a D10, whose kites have long and short sides, the edge is a long one.
 */
export const dieEdge = (faces: DieFaces, size: number, measure: string) =>
  measure === 'edge' ? size : size / UNIT[faces].across;

/**
 * Each face's band from the top down: faces looking the same height up
 * share one. The top face is band 0, the bottom face the last.
 */
const bandsOf = (faces: Array<Face>) => {
  const levels = [
    ...new Set(faces.map(({ normal }) => Math.round(normal[1] * 1e6))),
  ].sort((a, b) => b - a);
  return faces.map(({ normal }) => levels.indexOf(Math.round(normal[1] * 1e6)));
};

/**
 * A die's numbers, face by face: `first` on top and the highest underneath.
 * The faces looking up count on from the top band down, round from the
 * front, and each face looking down takes the number that adds up with its
 * opposite face's to the same total, as on a real die.
 */
const dieNumbers = (faces: Array<Face>, first: number) => {
  const bands = bandsOf(faces);
  const azimuth = ({ normal }: Face) => {
    const angle = Math.atan2(normal[0], normal[2]);
    return angle < -SAME ? angle + 2 * Math.PI : angle;
  };
  // One face of each opposite pair: the higher, or on a D10, whose faces
  // beside the top one stand upright, the one to the front, then the right.
  const leads = (normal: Vertex) => {
    const [x, y, z] = normal;
    if (Math.abs(y) > SAME) return y > 0;
    if (Math.abs(z) > SAME) return z > 0;
    return x > 0;
  };
  const upward = range(faces.length)
    .filter(index => leads(faces[index].normal))
    .sort(
      (a, b) => bands[a] - bands[b] || azimuth(faces[a]) - azimuth(faces[b]),
    );
  const total = 2 * first + faces.length - 1;
  return upward.reduce((numbers, index, place) => {
    const opposite = faces.findIndex(
      other => dot3(other.normal, faces[index].normal) < -1 + SAME,
    );
    numbers.set(index, first + place);
    numbers.set(opposite, total - first - place);
    return numbers;
  }, new Map<number, number>());
};

const pairKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

interface Options {
  faces: DieFaces;
  edge: number;
  open: boolean;
  numbers: boolean;
  /** Whether the longest edges show the size measurement. */
  edgeKeyed: boolean;
}

/**
 * The die as a faceted solid, standing on its bottom face. The faces come
 * in bands from the top down, the bottom face last; an open face is the
 * bottom one.
 */
export const dieSolid = ({
  faces: count,
  edge,
  open,
  numbers,
  edgeKeyed,
}: Options): FacetedSolid => {
  const unit = UNIT[count];
  const bands = bandsOf(unit.faces);
  const bottom = Math.max(...bands);
  const dice = dieNumbers(unit.faces, dieFirstNumber(count));
  const order = range(unit.faces.length).sort((a, b) => bands[a] - bands[b]);
  const rise = (edge * unit.across) / 2;
  const facets = order.map((index): Facet => {
    const number = dice.get(index) as number;
    return {
      corners: unit.faces[index].corners,
      name: numbers ? `Face ${number}` : 'Faces',
      ring: bands[index],
      ...(numbers ? { mark: String(number) } : {}),
      ...(open && bands[index] === bottom ? { open: true } : {}),
    };
  });
  const vertices = unit.vertices.map((vertex): Vertex => {
    const [x, y, z] = scale3(vertex, edge);
    return [x, y + rise, z];
  });
  return {
    vertices,
    facets,
    // On a D10 only the long sides are the edge measured.
    edgeKeys: (from, to) =>
      edgeKeyed &&
      Math.abs(distance3(vertices[from], vertices[to]) - edge) < edge * 1e-6
        ? ['size']
        : [],
  };
};

const BEVEL_NOTE =
  'Each piece is the outside of a face. Tilt the knife from straight down by the angle printed on each edge, sloping in under the piece so the back is smaller than the front, and the faces meet in crisp lines.';

const numberNote = (count: DieFaces) =>
  `The numbers show which face is which, to paint or carve on: opposite faces add up to ${2 * dieFirstNumber(count) + Number(count) - 1}, as on a die.`;

const OPEN_NOTE = 'The edges round the opening are left free.';

/**
 * A die-shaped solid, 10 kites, 12 pentagons or 20 triangles, sized across
 * its faces or along an edge, with the bottom face left open and a die's
 * numbers marked if asked. Card folds up from one net; other materials get
 * a piece for each face.
 */
export const polyhedronDie = (input: BuildInput): BuildResult => {
  const chosen = input.choices?.faces;
  const faces: DieFaces = isDieFaces(chosen) ? chosen : '20';
  const measure = input.choices?.measure ?? 'across';
  const edge = dieEdge(faces, input.dims.size, measure);
  const open = Boolean(input.options.open);
  const numbers = Boolean(input.options.numbers);
  const butt = input.material.join === 'butt';
  const solid = dieSolid({
    faces,
    edge,
    open,
    numbers,
    edgeKeyed: measure === 'edge',
  });
  const result = facetPieces(input, solid);
  if (!result.ok) return result;
  // Card folds up from a net, spreading out from the top face.
  const net =
    input.material.join === 'tabbed' ? facetNet(input, solid, 0) : undefined;
  const pieces: Array<Piece> = net ? [net] : result.pieces;
  const xs = solid.vertices.map(([x]) => x);
  const zs = solid.vertices.map(([, , z]) => z);
  const facts: Array<Fact> = [
    {
      label: 'Outside size',
      lengths: [
        Math.max(...xs) - Math.min(...xs),
        Math.max(...zs) - Math.min(...zs),
        edge * UNIT[faces].across,
      ],
    },
    { label: 'Edge length', lengths: [edge] },
    ...bevelFact(input, result.largestBevel),
  ];
  const notes = [
    ...(butt ? [BEVEL_NOTE] : []),
    ...(open ? [OPEN_NOTE] : []),
    ...(numbers ? [numberNote(faces)] : []),
  ];
  return {
    ok: true,
    pattern: { pieces, facts, notes, model: result.model },
  };
};

type Flat = readonly [number, number];

export interface DieFrontView {
  /** Every edge seen from the front, x to the right and y up, edges 1 long. */
  edges: Array<readonly [Flat, Flat]>;
  /** The outline the die makes against the background, round the outside. */
  outline: Array<Flat>;
  /**
   * A longest edge as long as the front shows one: on a D12 and a D20 the
   * top face's front edge, which faces the viewer at its true length; on a
   * D10 a long side standing up its left, as tall as across faces.
   */
  frontEdge: readonly [Flat, Flat];
  width: number;
  /** Across faces: the die stands on one and the opposite one is on top. */
  height: number;
}

/** The smallest convex outline round the points (Andrew's monotone chain). */
const hull = (points: Array<Flat>): Array<Flat> => {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o: Flat, a: Flat, b: Flat) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: Array<Flat>) =>
    list.reduce<Array<Flat>>((chain, point) => {
      while (
        chain.length >= 2 &&
        turn(chain[chain.length - 2], chain[chain.length - 1], point) <= SAME
      )
        chain.pop();
      return [...chain, point];
    }, []);
  const lower = half(sorted);
  const upper = half([...sorted].reverse());
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
};

/**
 * The die standing on a face, as seen from the front: the edges of every
 * face turned towards the viewer, sitting on y = 0 and centred on x = 0.
 * For drawing how it's measured.
 */
export const dieFrontView = (faces: DieFaces): DieFrontView => {
  const unit = UNIT[faces];
  const low = Math.min(...unit.vertices.map(([, y]) => y));
  // Rounded, so corners level to the last digit tie exactly: the server and
  // the browser round trig apart, and would otherwise sort them apart.
  const tidy = (value: number) => Math.round(value * 1e6) / 1e6;
  const flat = (index: number): Flat => {
    const [x, y] = unit.vertices[index];
    return [tidy(x), tidy(y - low)];
  };
  const seen = new Map<string, readonly [Flat, Flat]>();
  unit.faces
    .filter(({ normal }) => normal[2] > SAME)
    .forEach(({ corners }) =>
      corners.forEach((corner, index) => {
        const next = corners[(index + 1) % corners.length];
        seen.set(pairKey(corner, next), [flat(corner), flat(next)]);
      }),
    );
  // Of the longest edges in view, the one the front shows longest, then the
  // highest, then the leftmost.
  const longest = Math.max(
    ...unit.faces.flatMap(({ corners }) =>
      corners.map((corner, index) =>
        distance3(
          unit.vertices[corner],
          unit.vertices[corners[(index + 1) % corners.length]],
        ),
      ),
    ),
  );
  const shown = ([p, q]: readonly [Flat, Flat]) =>
    Math.hypot(q[0] - p[0], q[1] - p[1]);
  const [a, b] = [...seen.entries()]
    .filter(([key]) => {
      const [from, to] = key.split('-').map(Number);
      return (
        Math.abs(distance3(unit.vertices[from], unit.vertices[to]) - longest) <
        1e-6
      );
    })
    .map(([, edge]) => edge)
    .reduce((best, edge) => {
      const gain = shown(edge) - shown(best);
      if (Math.abs(gain) > 1e-6) return gain > 0 ? edge : best;
      const rise = edge[0][1] + edge[1][1] - (best[0][1] + best[1][1]);
      if (Math.abs(rise) > 1e-6) return rise > 0 ? edge : best;
      return edge[0][0] + edge[1][0] < best[0][0] + best[1][0] ? edge : best;
    })
    .slice()
    .sort((p, q) => p[0] - q[0]);
  const xs = unit.vertices.map(([x]) => x);
  return {
    outline: hull(range(unit.vertices.length).map(flat)),
    edges: [...seen.values()],
    frontEdge: [a, b],
    width: Math.max(...xs) - Math.min(...xs),
    height: unit.across,
  };
};
