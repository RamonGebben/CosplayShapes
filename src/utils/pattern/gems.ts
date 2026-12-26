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

export const bipyramid = (input: BuildInput): BuildResult => {
  const { sides, width, depth, height } = input.dims;
  const double = Boolean(input.options.double);
  const below = double ? input.dims.below : 0;
  // In foam the facets sit on top of the base, so the widest part is lifted
  // by its thickness and the whole gem keeps the height asked for.
  const seat =
    !double && input.material.join === 'butt' ? input.thicknessMm : 0;
  if (seat >= height)
    return {
      ok: false,
      field: 'thickness',
      message:
        'The material is thicker than the gem is tall. Use thinner material or make the gem taller.',
    };
  const ring = ovalCorners(sides, width, depth);
  const apex = sides;
  const nadir = sides + 1;
  const vertices: Array<Vertex> = [
    ...ring.map(([x, z]): Vertex => [x, below + seat, z]),
    [0, below + height, 0],
    ...(double ? [[0, 0, 0] as Vertex] : []),
  ];
  const next = (index: number) => (index + 1) % sides;
  const facets: Array<Facet> = [
    ...range(sides).map(index => ({
      corners: [index, next(index), apex],
      name: double ? 'Top facets' : 'Facets',
      ring: 0,
    })),
    ...(double
      ? range(sides).map(index => ({
          corners: [next(index), index, nadir],
          name: 'Bottom facets',
          ring: 1,
        }))
      : [
          {
            corners: range(sides).reverse(),
            name: 'Base',
            ring: 1,
            seat: true,
          },
        ]),
  ];
  const result = facetPieces(input, {
    vertices,
    facets,
    edgeKeys: (from, to) => {
      if (from === apex || to === apex) return ['height', 'seam'];
      if (from === nadir || to === nadir) return ['below', 'seam'];
      return ['width', 'depth'];
    },
  });
  if (!result.ok) return result;
  const slant = (tip: Vertex) =>
    Math.max(
      ...range(sides).map(index => {
        const [x, y, z] = vertices[index];
        return Math.hypot(x - tip[0], y - tip[1], z - tip[2]);
      }),
    );
  const facts: Array<Fact> = [
    { label: 'Outside size', lengths: [...outlineSize(ring), below + height] },
    { label: 'Longest edge to the point', lengths: [slant(vertices[apex])] },
    ...(double
      ? [
          {
            label: 'Longest edge to the bottom point',
            lengths: [slant(vertices[nadir])],
          },
        ]
      : []),
    ...(input.material.join === 'butt'
      ? [{ label: 'Largest bevel', degrees: result.largestBevel }]
      : []),
  ];
  const model =
    seat > 0 && result.model.kind === 'solid'
      ? withBaseBand(result.model, range(sides), facets.length - 1)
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
