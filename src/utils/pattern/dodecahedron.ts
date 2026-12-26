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
const unit3 = (a: Vertex): Vertex => {
  const length = Math.sqrt(dot3(a, a));
  return [a[0] / length, a[1] / length, a[2] / length];
};

const signs = [-1, 1];

/** The three turns of a point round its axes: (x, y, z), (y, z, x), (z, x, y). */
const cycles = ([x, y, z]: Vertex): Array<Vertex> => [
  [x, y, z],
  [y, z, x],
  [z, x, y],
];

/**
 * A regular dodecahedron's corners with edges 2 / φ long: a cube's corners
 * and three golden rectangles through the middle.
 */
const CORNERS: Array<Vertex> = [
  ...signs.flatMap(x =>
    signs.flatMap(y => signs.map((z): Vertex => [x, y, z])),
  ),
  ...signs.flatMap(a => signs.flatMap(b => cycles([0, a / PHI, b * PHI]))),
];
const UNIT_EDGE = 2 / PHI;

/** Which way each face looks, from the middle: an icosahedron's corners. */
const NORMALS = signs.flatMap(a =>
  signs.flatMap(b => cycles([0, a * PHI, b]).map(unit3)),
);

/** Turns `point` round the unit `axis` by `angle` (Rodrigues). */
const rotate = (point: Vertex, axis: Vertex, angle: number): Vertex => {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const across = cross3(axis, point);
  const along = dot3(axis, point) * (1 - cos);
  const turned = (index: 0 | 1 | 2) =>
    point[index] * cos + across[index] * sin + axis[index] * along;
  return [turned(0), turned(1), turned(2)];
};

const TOP = NORMALS[0];
const TILT_AXIS = unit3(cross3(TOP, [0, 1, 0]));
const TILT = Math.acos(TOP[1]);

/** Sits the solid on a face, y up, with an edge of the top face to the front. */
const upright = (point: Vertex) => rotate(point, TILT_AXIS, TILT);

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

/**
 * The upright solid, with edges 1 long, turned so a top edge faces the
 * front: the face below it then looks straight at the maker.
 */
const UNIT = (() => {
  const tilted = CORNERS.map(corner =>
    upright([
      corner[0] / UNIT_EDGE,
      corner[1] / UNIT_EDGE,
      corner[2] / UNIT_EDGE,
    ]),
  );
  const normals = NORMALS.map(upright);
  const top = facesOf(tilted, normals)[0];
  const [a, b] = top.corners.map(index => tilted[index]);
  const middle = [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2];
  const spin = Math.atan2(middle[0], middle[1]);
  const turn = (point: Vertex) => rotate(point, [0, 1, 0], -spin);
  const vertices = tilted.map(turn);
  return { vertices, faces: facesOf(vertices, normals.map(turn)) };
})();

/** Face to opposite face, for an edge 1 long. */
const UNIT_ACROSS =
  2 * dot3(UNIT.vertices[UNIT.faces[0].corners[0]], UNIT.faces[0].normal);

/** The edge length a size gives, measured across faces or along an edge. */
export const dodecahedronEdge = (size: number, measure: string) =>
  measure === 'edge' ? size : size / UNIT_ACROSS;

type Band = 'top' | 'upper' | 'lower' | 'bottom';

const bandOf = ({ normal }: Face): Band => {
  if (normal[1] > 1 - SAME) return 'top';
  if (normal[1] < -1 + SAME) return 'bottom';
  return normal[1] > 0 ? 'upper' : 'lower';
};

const RING: Record<Band, number> = { top: 0, upper: 1, lower: 2, bottom: 3 };

/**
 * A die's numbers, face by face: 1 on top and 12 underneath, the upper ring
 * 2 to 6 round from the front and each lower face the number that adds up
 * to 13 with the face opposite.
 */
const dieNumbers = (faces: Array<Face>) => {
  const azimuth = ({ normal }: Face) => {
    const angle = Math.atan2(normal[0], normal[2]);
    return angle < -SAME ? angle + 2 * Math.PI : angle;
  };
  const upper = faces
    .map((face, index) => ({ face, index }))
    .filter(({ face }) => bandOf(face) === 'upper')
    .sort((a, b) => azimuth(a.face) - azimuth(b.face));
  const numbers = new Map<number, number>();
  faces.forEach((face, index) => {
    if (bandOf(face) === 'top') numbers.set(index, 1);
    if (bandOf(face) === 'bottom') numbers.set(index, 12);
  });
  upper.forEach(({ face, index }, place) => {
    numbers.set(index, place + 2);
    const opposite = faces.findIndex(
      other => dot3(other.normal, face.normal) < -1 + SAME,
    );
    numbers.set(opposite, 11 - place);
  });
  return numbers;
};

const NAMES: Record<Band, string> = {
  top: 'Top face',
  upper: 'Side faces',
  lower: 'Small faces',
  bottom: 'Bottom face',
};

const pairKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

interface Options {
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
 * The dodecahedron as a faceted solid: whole, or cut through the middle
 * onto a flat base. The faces come in bands from the top down, a base or
 * the bottom face last, and an open face is the bottom one, or the base.
 */
export const dodecahedronSolid = ({
  edge,
  half,
  open,
  numbers,
  lift,
  edgeKeyed,
}: Options): FacetedSolid => {
  const scaled = UNIT.vertices.map(([x, y, z]): Vertex => [
    x * edge,
    y * edge,
    z * edge,
  ]);
  const order = range(UNIT.faces.length).sort(
    (a, b) => RING[bandOf(UNIT.faces[a])] - RING[bandOf(UNIT.faces[b])],
  );
  const dice = dieNumbers(UNIT.faces);
  const faces = order.map(index => ({
    face: UNIT.faces[index],
    band: bandOf(UNIT.faces[index]),
    number: dice.get(index) as number,
  }));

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

  const kept = faces
    .map(entry => ({
      ...entry,
      corners: half ? clip(entry.face.corners) : entry.face.corners,
    }))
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

  const facets: Array<Facet> = [
    ...kept.map(({ corners, band, number }): Facet => {
      // On the half, the small faces keep only a tip: too little to number.
      const marked = numbers && !(half && band === 'lower');
      const lastOpen = !half && open && band === 'bottom';
      return {
        corners: corners.map(at),
        name: marked ? `Face ${number}` : half ? NAMES[band] : 'Faces',
        ring: RING[band],
        ...(marked ? { mark: String(number) } : {}),
        ...(lastOpen ? { open: true } : {}),
      };
    }),
    ...(half
      ? [
          {
            // Seen from below the corners run the other way.
            corners: [...ringCorners].reverse().map(at),
            name: 'Base',
            ring: 4,
            ...(open ? { open: true } : { seat: true }),
          },
        ]
      : []),
  ];
  // Whole, it stands on its bottom face; cut, on the base.
  const rise = lift + (half ? 0 : (edge * UNIT_ACROSS) / 2);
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

const NUMBER_NOTE =
  'The numbers show which face is which, to paint or carve on: opposite faces add up to 13, as on a die.';

const OPEN_NOTE = 'The edges round the opening are left free.';

/**
 * A regular dodecahedron, sized across its faces or along an edge: whole,
 * or cut through the middle with a flat back for armour, with a face or the
 * base left open and a die's numbers marked if asked. Card folds up from
 * one net; other materials get a piece for each face.
 */
export const dodecahedron = (input: BuildInput): BuildResult => {
  const measure = input.choices?.measure ?? 'across';
  const edge = dodecahedronEdge(input.dims.size, measure);
  const half = Boolean(input.options.half);
  const open = Boolean(input.options.open);
  const numbers = Boolean(input.options.numbers);
  const butt = input.material.join === 'butt';
  const lift = half && !open && butt ? input.thicknessMm : 0;
  const solid = dodecahedronSolid({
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
  const across = edge * UNIT_ACROSS;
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
    ...(numbers ? [NUMBER_NOTE] : []),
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
