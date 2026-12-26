import { TAU, range } from './geometry';
import { facetPieces, type Facet, type Vertex } from './facets';
import type { BuildInput, BuildResult, Fact, ModelSpec } from './types';

/**
 * The corners of an n-sided outline on an oval width by depth. The same
 * width and depth make a regular outline. Corners go at the sides when the
 * count allows, and at the front too for a multiple of 4, so the outline
 * reaches the width and depth asked for; otherwise a flat side faces front.
 */
export const ovalCorners = (
  sides: number,
  width: number,
  depth: number,
): Array<readonly [number, number]> =>
  range(sides).map(index => {
    const turn = sides % 4 === 0 ? 0 : Math.PI / sides;
    const angle = (TAU * index) / sides + turn;
    return [(Math.sin(angle) * width) / 2, (Math.cos(angle) * depth) / 2];
  });

/** How far an outline reaches side to side and front to back. */
export const outlineSize = (corners: Array<readonly [number, number]>) => {
  const span = (values: Array<number>) =>
    Math.max(...values) - Math.min(...values);
  return [span(corners.map(([x]) => x)), span(corners.map(([, z]) => z))];
};

const BEVEL_NOTE =
  'Each piece is the outside of a facet. Tilt the knife from straight down by the angle printed on each edge, sloping in under the piece, and the facets meet in crisp lines.';

/** The notes every gem shape gives. */
export const gemNotes = (input: BuildInput) =>
  input.material.join === 'butt' ? [BEVEL_NOTE] : [];

/**
 * The model of a flat-backed gem whose facets sit on a base of this
 * thickness: the base's straight-cut edge shows as a band under the facets.
 */
const withBaseBand = (
  model: Extract<ModelSpec, { kind: 'solid' }>,
  ring: Array<number>,
  base: number,
): ModelSpec => {
  const start = model.vertices.length;
  const under = (index: number) => start + index;
  const next = (index: number) => (index + 1) % ring.length;
  return {
    ...model,
    vertices: [
      ...model.vertices,
      ...ring.map(index => {
        const [x, , z] = model.vertices[index];
        return [x, 0, z] as const;
      }),
    ],
    faces: [
      ...model.faces.filter((_, index) => index !== base),
      ring.map((_, index) => under(index)).reverse(),
      ...ring.map((_, index) => [
        ring[next(index)],
        ring[index],
        under(index),
        under(next(index)),
      ]),
    ],
    lines: [
      ...model.lines,
      ...ring.map((_, index) => ({
        keys: ['width', 'depth'],
        points: [
          [model.vertices[ring[index]][0], 0, model.vertices[ring[index]][2]],
          [
            model.vertices[ring[next(index)]][0],
            0,
            model.vertices[ring[next(index)]][2],
          ],
        ] as Array<readonly [number, number, number]>,
      })),
    ],
  };
};

type Corners = Array<readonly [number, number]>;

/** One level of a stacked solid: its corners at a height. */
export interface Ring {
  corners: Corners;
  y: number;
  /** What the ring's own edges show. */
  keys: Array<string>;
}

/** The faces between one ring and the next. */
export interface Band {
  name: string;
  /** What the edges running from one ring to the next show. */
  keys: Array<string>;
}

/** How a stack ends: in a point, or a flat face across its last ring. */
export type StackEnd =
  | { kind: 'point'; y: number; name: string; keys: Array<string> }
  | { kind: 'flat'; name: string; seat?: boolean };

const pairKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

/**
 * A solid stacked from rings with the same number of corners, bottom to
 * top, with a band of faces between each ring and the next and an end on
 * each side. The facets run from the top band down, then the top end, then
 * the bottom end, which is the order their pieces are listed in.
 */
export const stackedSolid = ({
  rings,
  bands,
  top,
  bottom,
}: {
  rings: Array<Ring>;
  bands: Array<Band>;
  top: StackEnd;
  bottom: StackEnd;
}) => {
  const sides = rings[0].corners.length;
  const at = (ring: number, corner: number) => ring * sides + (corner % sides);
  const ringVertices = rings.flatMap(ring =>
    ring.corners.map(([x, z]): Vertex => [x, ring.y, z]),
  );
  const topPoint = ringVertices.length;
  const bottomPoint = topPoint + (top.kind === 'point' ? 1 : 0);
  const vertices: Array<Vertex> = [
    ...ringVertices,
    ...(top.kind === 'point' ? [[0, top.y, 0] as Vertex] : []),
    ...(bottom.kind === 'point' ? [[0, bottom.y, 0] as Vertex] : []),
  ];
  const last = rings.length - 1;
  const keys = new Map<string, Array<string>>([
    ...rings.flatMap((ring, index) =>
      range(sides).map(
        corner =>
          [
            pairKey(at(index, corner), at(index, corner + 1)),
            ring.keys,
          ] as const,
      ),
    ),
    ...bands.flatMap((band, index) =>
      range(sides).map(
        corner =>
          [
            pairKey(at(index, corner), at(index + 1, corner)),
            band.keys,
          ] as const,
      ),
    ),
    ...(top.kind === 'point'
      ? range(sides).map(
          corner => [pairKey(at(last, corner), topPoint), top.keys] as const,
        )
      : []),
    ...(bottom.kind === 'point'
      ? range(sides).map(
          corner => [pairKey(at(0, corner), bottomPoint), bottom.keys] as const,
        )
      : []),
  ]);
  const endFacets = (end: StackEnd, ring: number, isTop: boolean) => {
    if (end.kind === 'flat') {
      const corners = range(sides).map(corner => at(ring, corner));
      return [
        {
          corners: isTop ? corners : corners.reverse(),
          name: end.name,
          ...(end.seat ? { seat: true } : {}),
        },
      ];
    }
    const point = isTop ? topPoint : bottomPoint;
    return range(sides).map(corner => ({
      corners: isTop
        ? [at(ring, corner), at(ring, corner + 1), point]
        : [at(ring, corner + 1), at(ring, corner), point],
      name: end.name,
    }));
  };
  const groups = [
    ...[...bands.keys()].reverse().map(index =>
      range(sides).map(corner => ({
        corners: [
          at(index, corner),
          at(index, corner + 1),
          at(index + 1, corner + 1),
          at(index + 1, corner),
        ],
        name: bands[index].name,
      })),
    ),
    endFacets(top, last, true),
    endFacets(bottom, 0, false),
  ];
  const facets: Array<Facet> = groups.flatMap((group, ring) =>
    group.map(facet => ({ ...facet, ring })),
  );
  return {
    vertices,
    facets,
    edgeKeys: (from: number, to: number) => keys.get(pairKey(from, to)) ?? [],
  };
};

const TOO_THICK_TO_SEAT = {
  ok: false,
  field: 'thickness',
  message:
    'The material is thicker than the gem is tall. Use thinner material or make the gem taller.',
} as const;

/** The longest edge from a point to the ring next to it. */
const longestTo = (
  vertices: Array<Vertex>,
  ring: Array<number>,
  point: number,
) =>
  Math.max(
    ...ring.map(index => {
      const [x, y, z] = vertices[index];
      const [px, py, pz] = vertices[point];
      return Math.hypot(x - px, y - py, z - pz);
    }),
  );

const bevelFact = (input: BuildInput, largestBevel: number): Array<Fact> =>
  input.material.join === 'butt'
    ? [{ label: 'Largest bevel', degrees: largestBevel }]
    : [];

/**
 * A gem round a ring of facets: up to a point, or to a flat top `table`
 * wide, and down to a flat back or, with `double`, a second point.
 */
const buildGem = (input: BuildInput, table?: number): BuildResult => {
  const { sides, width, depth, height } = input.dims;
  const double = Boolean(input.options.double);
  const below = double ? input.dims.below : 0;
  if (table !== undefined && table >= width)
    return {
      ok: false,
      field: 'table',
      message: 'Make the flat top narrower than the gem’s width.',
    };
  // In foam the facets sit on top of the base, so the widest part is lifted
  // by its thickness and the whole gem keeps the height asked for.
  const seat =
    !double && input.material.join === 'butt' ? input.thicknessMm : 0;
  if (seat >= height) return TOO_THICK_TO_SEAT;
  const ring = ovalCorners(sides, width, depth);
  const sloping = double ? 'Top facets' : 'Facets';
  const girdle: Ring = {
    corners: ring,
    y: below + seat,
    keys: ['width', 'depth'],
  };
  const top =
    table === undefined
      ? undefined
      : ovalCorners(sides, table, (table * depth) / width);
  const solid = stackedSolid({
    rings:
      top === undefined
        ? [girdle]
        : [girdle, { corners: top, y: below + height, keys: ['table'] }],
    bands:
      top === undefined ? [] : [{ name: sloping, keys: ['height', 'seam'] }],
    top:
      top === undefined
        ? {
            kind: 'point',
            y: below + height,
            name: sloping,
            keys: ['height', 'seam'],
          }
        : { kind: 'flat', name: 'Flat top' },
    bottom: double
      ? { kind: 'point', y: 0, name: 'Bottom facets', keys: ['below', 'seam'] }
      : { kind: 'flat', name: 'Base', seat: true },
  });
  const result = facetPieces(input, solid);
  if (!result.ok) return result;
  const { vertices } = solid;
  const girdleCorners = range(sides);
  const facts: Array<Fact> = [
    { label: 'Outside size', lengths: [...outlineSize(ring), below + height] },
    top === undefined
      ? {
          label: 'Longest edge to the point',
          lengths: [longestTo(vertices, girdleCorners, sides)],
        }
      : { label: 'Flat top', lengths: outlineSize(top) },
    ...(double
      ? [
          {
            label: 'Longest edge to the bottom point',
            lengths: [longestTo(vertices, girdleCorners, vertices.length - 1)],
          },
        ]
      : []),
    ...bevelFact(input, result.largestBevel),
  ];
  const model =
    seat > 0 && result.model.kind === 'solid'
      ? withBaseBand(result.model, girdleCorners, solid.facets.length - 1)
      : result.model;
  return {
    ok: true,
    pattern: {
      pieces: result.pieces,
      facts,
      notes: [
        ...gemNotes(input),
        ...(seat > 0
          ? [
              'Cut the base straight down. The facets sit on top of it, so their bottom edges are bevelled to sit flat.',
            ]
          : []),
      ],
      model,
    },
  };
};

export const bipyramid = (input: BuildInput): BuildResult => buildGem(input);

export const brilliantCut = (input: BuildInput): BuildResult =>
  buildGem(input, input.dims.table);

/**
 * A crystal: a faceted column `length` long with a pointed tip, flat at the
 * bottom or pointed there too, and narrowing towards the tip when tapered.
 */
export const crystalPoint = (input: BuildInput): BuildResult => {
  const { sides, width, depth, length, tip } = input.dims;
  const double = Boolean(input.options.double);
  const taper = Boolean(input.options.taper);
  const bottomTip = double ? input.dims.bottomTip : 0;
  const topWidth = taper ? input.dims.topWidth : width;
  if (taper && topWidth >= width)
    return {
      ok: false,
      field: 'topWidth',
      message:
        'Make it narrower than the width, or turn off Narrow towards the tip.',
    };
  const bottomRing = ovalCorners(sides, width, depth);
  const topRing = ovalCorners(sides, topWidth, (topWidth * depth) / width);
  const total = bottomTip + length + tip;
  const solid = stackedSolid({
    rings: [
      { corners: bottomRing, y: bottomTip, keys: ['width', 'depth'] },
      {
        corners: topRing,
        y: bottomTip + length,
        keys: taper ? ['topWidth'] : ['width', 'depth'],
      },
    ],
    bands: [{ name: 'Sides', keys: ['length', 'seam'] }],
    top: {
      kind: 'point',
      y: total,
      name: 'Tip facets',
      keys: ['tip', 'seam'],
    },
    bottom: double
      ? {
          kind: 'point',
          y: 0,
          name: 'Bottom tip facets',
          keys: ['bottomTip', 'seam'],
        }
      : { kind: 'flat', name: 'Bottom' },
  });
  const result = facetPieces(input, solid);
  if (!result.ok) return result;
  const { vertices } = solid;
  const topCorners = range(sides).map(index => sides + index);
  const facts: Array<Fact> = [
    {
      label: 'Outside size',
      lengths: [
        ...outlineSize(bottomRing).map((size, axis) =>
          Math.max(size, outlineSize(topRing)[axis]),
        ),
        total,
      ],
    },
    {
      label: 'Longest edge to the tip',
      lengths: [longestTo(vertices, topCorners, sides * 2)],
    },
    ...(double
      ? [
          {
            label: 'Longest edge to the bottom point',
            lengths: [longestTo(vertices, range(sides), sides * 2 + 1)],
          },
        ]
      : []),
    ...bevelFact(input, result.largestBevel),
  ];
  return {
    ok: true,
    pattern: {
      pieces: result.pieces,
      facts,
      notes: gemNotes(input),
      model: result.model,
    },
  };
};
