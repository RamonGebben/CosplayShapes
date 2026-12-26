import {
  facetNet,
  facetPieces,
  type Facet,
  type FacetedSolid,
  type Vertex,
} from './facets';
import { BASE_NOTE, bevelFact, withBaseBand } from './gems';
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

/** The face counts a die comes in: the regular solids made of them. */
export type DieFaces = '12' | '20';

const SOLIDS: Record<
  DieFaces,
  { corners: Array<Vertex>; normals: Array<Vertex> }
> = {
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

/**
 * A regular solid with edges 1 long, sat on a face with y up and turned so
 * an edge of the top face is at the front: the face below it then looks
 * straight at the maker.
 */
const uprightSolid = ({
  corners,
  normals,
}: {
  corners: Array<Vertex>;
  normals: Array<Vertex>;
}): UnitSolid => {
  const edge = Math.min(
    ...corners.slice(1).map(corner => {
      const [dx, dy, dz] = [0, 1, 2].map(
        axis => corner[axis] - corners[0][axis],
      );
      return Math.hypot(dx, dy, dz);
    }),
  );
  const [top] = normals;
  const axis = unit3(cross3(top, [0, 1, 0]));
  const tilt = Math.acos(top[1]);
  const upright = (point: Vertex) => rotate(point, axis, tilt);
  const tilted = corners.map(corner => upright(scale3(corner, 1 / edge)));
  const tiltedNormals = normals.map(upright);
  const [a, b] = facesOf(tilted, tiltedNormals)[0].corners.map(
    index => tilted[index],
  );
  const spin = Math.atan2((a[0] + b[0]) / 2, (a[2] + b[2]) / 2);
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
  '12': uprightSolid(SOLIDS['12']),
  '20': uprightSolid(SOLIDS['20']),
};

export const isDieFaces = (value: string | undefined): value is DieFaces =>
  value === '12' || value === '20';

/** The edge length a size gives, measured across faces or along an edge. */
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
 * A die's numbers, face by face: 1 on top and the highest underneath. The
 * faces looking up count on from the top band down, round from the front,
 * and each face looking down takes the number that adds up with its
 * opposite face's to one more than the count, as on a real die.
 */
const dieNumbers = (faces: Array<Face>) => {
  const bands = bandsOf(faces);
  const azimuth = ({ normal }: Face) => {
    const angle = Math.atan2(normal[0], normal[2]);
    return angle < -SAME ? angle + 2 * Math.PI : angle;
  };
  const upward = range(faces.length)
    .filter(index => faces[index].normal[1] > SAME)
    .sort(
      (a, b) => bands[a] - bands[b] || azimuth(faces[a]) - azimuth(faces[b]),
    );
  const total = faces.length + 1;
  return upward.reduce((numbers, index, place) => {
    const opposite = faces.findIndex(
      other => dot3(other.normal, faces[index].normal) < -1 + SAME,
    );
    numbers.set(index, place + 1);
    numbers.set(opposite, total - place - 1);
    return numbers;
  }, new Map<number, number>());
};

const pairKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

interface Options {
  faces: DieFaces;
  edge: number;
  half: boolean;
  open: boolean;
  numbers: boolean;
  /** How far a flat back's base lifts the faces, in mm. */
  lift: number;
  /** Whether the full edges show the size measurement. */
  edgeKeyed: boolean;
}

/**
 * The die as a faceted solid: whole, or cut through the middle onto a flat
 * base. The faces come in bands from the top down, the bottom face or the
 * base last; an open face is the bottom one, or the base.
 */
export const dieSolid = ({
  faces: count,
  edge,
  half,
  open,
  numbers,
  lift,
  edgeKeyed,
}: Options): FacetedSolid => {
  const unit = UNIT[count];
  const scaled = unit.vertices.map(vertex => scale3(vertex, edge));
  const bands = bandsOf(unit.faces);
  const bottom = Math.max(...bands);
  const dice = dieNumbers(unit.faces);
  const order = range(unit.faces.length).sort((a, b) => bands[a] - bands[b]);

  // Cut through the middle: every edge crossing it gets a corner there.
  const vertices: Array<Vertex> = [...scaled];
  const cuts = new Map<string, number>();
  const cutAt = (a: number, b: number) => {
    const key = pairKey(a, b);
    const found = cuts.get(key);
    if (found !== undefined) return found;
    const [pa, pb] = [scaled[a], scaled[b]];
    const t = pa[1] / (pa[1] - pb[1]);
    vertices.push([
      pa[0] + (pb[0] - pa[0]) * t,
      0,
      pa[2] + (pb[2] - pa[2]) * t,
    ]);
    cuts.set(key, vertices.length - 1);
    return vertices.length - 1;
  };
  const above = (index: number) => scaled[index][1] > 0;
  const clip = (corners: Array<number>) =>
    corners.flatMap((corner, index) => {
      const next = corners[(index + 1) % corners.length];
      const here = above(corner) ? [corner] : [];
      return above(corner) === above(next)
        ? here
        : [...here, cutAt(corner, next)];
    });

  const kept = order
    .map(index => {
      const { corners, normal } = unit.faces[index];
      const cut = half ? clip(corners) : corners;
      return {
        corners: cut,
        band: bands[index],
        number: dice.get(index) as number,
        up: normal[1] > SAME,
        // A corner on the cut means the face was cut.
        clipped: cut.some(corner => corner >= scaled.length),
      };
    })
    .filter(({ corners }) => corners.length >= 3);
  const ringCorners = startAtLowest(
    [...cuts.values()].sort((a, b) => {
      const angle = (index: number) =>
        Math.atan2(vertices[index][0], vertices[index][2]);
      return angle(a) - angle(b);
    }),
  );

  // Only the corners still in use, renumbered, with the base's lift.
  const used = [
    ...new Set([
      ...kept.flatMap(({ corners }) => corners),
      ...(half ? ringCorners : []),
    ]),
  ].sort((a, b) => a - b);
  const renumber = new Map(used.map((index, place) => [index, place]));
  const at = (index: number) => renumber.get(index) as number;
  const original = new Set(
    range(scaled.length)
      .filter(index => renumber.has(index))
      .map(at),
  );

  /** On the half: the top, the faces left whole, and the cut ones. */
  const halfName = ({
    band,
    up,
    clipped,
  }: {
    band: number;
    up: boolean;
    clipped: boolean;
  }) => {
    if (band === 0) return 'Top face';
    if (!clipped) return 'Upper faces';
    return up ? 'Side faces' : 'Small faces';
  };

  const facets: Array<Facet> = [
    ...kept.map((face): Facet => {
      // On the half, a face looking down keeps only a tip: too little to number.
      const marked = numbers && (!half || face.up);
      return {
        corners: face.corners.map(at),
        name: marked ? `Face ${face.number}` : half ? halfName(face) : 'Faces',
        ring: face.band,
        ...(marked ? { mark: String(face.number) } : {}),
        ...(!half && open && face.band === bottom ? { open: true } : {}),
      };
    }),
    ...(half
      ? [
          {
            // Seen from below the corners run the other way.
            corners: [...ringCorners].reverse().map(at),
            name: 'Base',
            ring: bottom + 1,
            ...(open ? { open: true } : { seat: true }),
          },
        ]
      : []),
  ];
  // Whole, it stands on its bottom face; cut, on the base.
  const rise = lift + (half ? 0 : (edge * unit.across) / 2);
  return {
    vertices: used.map(index => {
      const [x, y, z] = vertices[index];
      return [x, y + rise, z];
    }),
    facets,
    edgeKeys: (from, to) =>
      edgeKeyed && original.has(from) && original.has(to) ? ['size'] : [],
  };
};

const BEVEL_NOTE =
  'Each piece is the outside of a face. Tilt the knife from straight down by the angle printed on each edge, sloping in under the piece so the back is smaller than the front, and the faces meet in crisp lines.';

const numberNote = (count: DieFaces) =>
  `The numbers show which face is which, to paint or carve on: opposite faces add up to ${Number(count) + 1}, as on a die.`;

const OPEN_NOTE = 'The edges round the opening are left free.';

/**
 * A die-shaped regular solid, 12 pentagons or 20 triangles, sized across
 * its faces or along an edge: whole, or cut through the middle with a flat
 * back for armour, with a face or the base left open and a die's numbers
 * marked if asked. Card folds up from one net; other materials get a piece
 * for each face.
 */
export const polyhedronDie = (input: BuildInput): BuildResult => {
  const chosen = input.choices?.faces;
  const faces: DieFaces = isDieFaces(chosen) ? chosen : '20';
  const measure = input.choices?.measure ?? 'across';
  const edge = dieEdge(faces, input.dims.size, measure);
  const half = Boolean(input.options.half);
  const open = Boolean(input.options.open);
  const numbers = Boolean(input.options.numbers);
  const butt = input.material.join === 'butt';
  const lift = half && !open && butt ? input.thicknessMm : 0;
  const solid = dieSolid({
    faces,
    edge,
    half,
    open,
    numbers,
    lift,
    edgeKeyed: measure === 'edge',
  });
  const result = facetPieces(input, solid);
  if (!result.ok) return result;
  // Card folds up from a net, from the base or, without one, the top.
  const root = half && !open ? solid.facets.length - 1 : 0;
  const net =
    input.material.join === 'tabbed' ? facetNet(input, solid, root) : undefined;
  const pieces: Array<Piece> = net ? [net] : result.pieces;
  const across = edge * UNIT[faces].across;
  const xs = solid.vertices.map(([x]) => x);
  const zs = solid.vertices.map(([, , z]) => z);
  const facts: Array<Fact> = [
    {
      label: 'Outside size',
      lengths: [
        Math.max(...xs) - Math.min(...xs),
        Math.max(...zs) - Math.min(...zs),
        half ? across / 2 + lift : across,
      ],
    },
    { label: 'Edge length', lengths: [edge] },
    ...bevelFact(input, result.largestBevel),
  ];
  const notes = [
    ...(butt ? [BEVEL_NOTE] : []),
    ...(butt && result.seated ? [BASE_NOTE] : []),
    ...(open ? [OPEN_NOTE] : []),
    ...(numbers ? [numberNote(faces)] : []),
  ];
  return {
    ok: true,
    pattern: {
      pieces,
      facts,
      notes,
      model:
        lift > 0 && result.model.kind === 'solid'
          ? withBaseBand(result.model, () => [])
          : result.model,
    },
  };
};

type Flat = readonly [number, number];

export interface DieFrontView {
  /** Every edge seen from the front, x to the right and y up, edges 1 long. */
  edges: Array<readonly [Flat, Flat]>;
  /** The outline the die makes against the background, round the outside. */
  outline: Array<Flat>;
  /** The top face's front edge, which faces the viewer at its true length. */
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
  const top = unit.faces[0].corners;
  // Turned so a top edge faces the front: the two corners nearest the viewer.
  const [a, b] = [...top]
    .sort((p, q) => unit.vertices[q][2] - unit.vertices[p][2])
    .slice(0, 2)
    .map(flat)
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
