import {
  HELMET_NOTE,
  headRadiusOf,
  isHelmet,
  openingFact,
  openingFits,
  openingTooWide,
} from './helmet';
import {
  TAU,
  arc,
  circle,
  letter,
  makePiece,
  notch,
  range,
  rect,
  regularPolygon,
  shift,
} from './geometry';
import type {
  BuildInput,
  BuildResult,
  ModelLine,
  PatternEdge,
  Piece,
  Polyline,
} from './types';

type Vertex = readonly [number, number, number];

const isTabbed = (input: BuildInput) => input.material.join === 'tabbed';

/**
 * Tags every edge of a polygon with the key for that edge and, where it is
 * glued to another, its join number. Both lists repeat round the polygon.
 */
const tagEdges = (
  polygon: Polyline,
  keys: Array<Array<string>>,
  joins: Array<number | undefined> = [],
): Array<PatternEdge> =>
  polygon.map((point, index) => {
    const join = joins.length > 0 ? joins[index % joins.length] : undefined;
    return {
      keys: keys[index % keys.length],
      points: [point, polygon[(index + 1) % polygon.length]],
      ...(join === undefined ? {} : { join }),
    };
  });

const midNotches = (polygon: Polyline) =>
  polygon.map((point, index) =>
    notch(point, polygon[(index + 1) % polygon.length], 0.5, polygon),
  );

interface FacePiece {
  name: string;
  cut: number;
  outline: Polyline;
  keys: Array<Array<string>>;
  /** Join numbers edge by edge, like keys; leave out an edge left free. */
  joins?: Array<number | undefined>;
  tabs?: Array<number>;
  /** The head opening cut out of the face, when worn as a helmet. */
  hole?: Polyline;
}

/** The edge round a head opening: left free, it joins nothing. */
const openingEdge = (hole: Polyline): PatternEdge => ({
  keys: ['head'],
  points: [...hole, hole[0]],
});

const facePieces = (input: BuildInput, faces: Array<FacePiece>) =>
  faces.map(({ name, cut, outline, keys, joins, tabs, hole }, index): Piece =>
    makePiece({
      id: letter(index),
      name,
      cut,
      outline,
      holes: hole ? [hole] : [],
      edges: [
        ...tagEdges(outline, keys, joins),
        ...(hole ? [openingEdge(hole)] : []),
      ],
      notches: midNotches(outline),
      tabs,
      seamMm: input.seamMm,
    }),
  );

/**
 * The head opening's radius when the shape is worn as a helmet and its
 * bottom is closed, or an error naming `what` when the bottom, `room` from
 * its middle to its nearest edge, is too small for it.
 */
const bottomOpening = (
  input: BuildInput,
  closed: boolean,
  room: number,
  what: string,
): { hole?: number; error?: BuildResult } => {
  if (!closed || !isHelmet(input)) return {};
  const hole = headRadiusOf(input);
  return openingFits(hole, room) ? { hole } : { error: openingTooWide(what) };
};

/** The head opening's fact and the padding note, or nothing. */
const openingExtras = (hole: number | undefined) =>
  hole === undefined
    ? { facts: [], notes: [] }
    : { facts: [openingFact(hole)], notes: [HELMET_NOTE] };

/** Model samples along each side of a face with a hole in it. */
const PER_SIDE = 16;

/**
 * A flat bottom face round a head opening, for the model: the face's sides
 * sampled and joined by quads to a circle at the same angles. The face is
 * centred on the axis and `corners` run the way its face winds; the new
 * vertices are numbered from `offset`.
 */
const holedFace = (corners: Array<Vertex>, hole: number, offset: number) => {
  const rim = corners.flatMap((from, index) => {
    const to = corners[(index + 1) % corners.length];
    return range(PER_SIDE).map((step): Vertex => {
      const t = step / PER_SIDE;
      return [
        from[0] + (to[0] - from[0]) * t,
        from[1] + (to[1] - from[1]) * t,
        from[2] + (to[2] - from[2]) * t,
      ];
    });
  });
  const inner = rim.map(([x, y, z]): Vertex => {
    const distance = Math.hypot(x, z);
    return [(x / distance) * hole, y, (z / distance) * hole];
  });
  const count = rim.length;
  return {
    vertices: [...rim, ...inner],
    faces: range(count).map(index => {
      const next = (index + 1) % count;
      return [
        offset + index,
        offset + next,
        offset + count + next,
        offset + count + index,
      ];
    }),
    line: { keys: ['head'], points: [...inner, inner[0]] } as ModelLine,
  };
};

/** The bottom face of a model, whole or round a head opening. */
const bottomFace = (
  vertices: Array<Vertex>,
  corners: Array<number>,
  hole: number | undefined,
) =>
  hole === undefined
    ? { vertices: [], faces: [corners], lines: [] }
    : (() => {
        const holed = holedFace(
          corners.map(index => vertices[index]),
          hole,
          vertices.length,
        );
        return {
          vertices: holed.vertices,
          faces: holed.faces,
          lines: [holed.line],
        };
      })();

const segmentLines = (
  vertices: Array<Vertex>,
  pairs: Array<[number, number, Array<string>]>,
): Array<ModelLine> =>
  pairs.map(([from, to, keys]) => ({
    keys,
    points: [vertices[from], vertices[to]],
  }));

const BUTT_BEVEL_NOTE =
  'Sizes are taken at the middle of the material. Bevel each edge at 45° so the faces meet at the corners.';

const flatNotes = (input: BuildInput) =>
  input.material.join === 'butt' && input.thicknessMm > 0
    ? [BUTT_BEVEL_NOTE]
    : [];

export const box = (input: BuildInput): BuildResult => {
  const { width, depth, height } = input.dims;
  const lid = Boolean(input.options.lid);
  const { hole, error } = bottomOpening(
    input,
    true,
    Math.min(width, depth) / 2,
    'box',
  );
  if (error) return error;
  const w = width + input.thicknessMm;
  const d = depth + input.thicknessMm;
  const h = height + input.thicknessMm;
  // A bottom with a head opening no longer matches the lid, so each is its own piece.
  const bottomAndLid: Array<FacePiece> =
    hole === undefined
      ? [
          {
            name: lid ? 'Bottom and lid' : 'Bottom',
            cut: lid ? 2 : 1,
            outline: rect(w, d),
            keys: [['width'], ['depth']],
            joins: [3, 4],
          },
        ]
      : [
          {
            name: 'Bottom',
            cut: 1,
            outline: rect(w, d),
            keys: [['width'], ['depth']],
            joins: [3, 4],
            hole: shift(circle(hole), w / 2, d / 2),
          },
          ...(lid
            ? [
                {
                  name: 'Lid',
                  cut: 1,
                  outline: rect(w, d),
                  keys: [['width'], ['depth']],
                  joins: [3, 4],
                },
              ]
            : []),
        ];
  const pieces = isTabbed(input)
    ? [boxNet(input, w, d, h, lid, hole)]
    : facePieces(input, [
        // Edges run top, right, bottom, left. Going round the box, a
        // front's right meets a side's left and that side's right the back's
        // left, so 1 and 2 cover all four corners.
        {
          name: 'Front and back',
          cut: 2,
          outline: rect(w, h),
          keys: [['width'], ['height']],
          joins: [lid ? 3 : undefined, 2, 3, 1],
        },
        {
          name: 'Sides',
          cut: 2,
          outline: rect(d, h),
          keys: [['depth'], ['height']],
          joins: [lid ? 4 : undefined, 1, 4, 2],
        },
        ...bottomAndLid,
      ]);
  const [x, z] = [width / 2, depth / 2];
  const vertices: Array<Vertex> = [
    [-x, 0, z],
    [x, 0, z],
    [x, 0, -z],
    [-x, 0, -z],
    [-x, height, z],
    [x, height, z],
    [x, height, -z],
    [-x, height, -z],
  ];
  const bottom = bottomFace(vertices, [3, 2, 1, 0], hole);
  const extras = openingExtras(hole);
  return {
    ok: true,
    pattern: {
      pieces,
      facts: [
        { label: 'Front and back', lengths: [w, h] },
        { label: 'Sides', lengths: [d, h] },
        {
          label: lid && hole === undefined ? 'Bottom and lid' : 'Bottom',
          lengths: [w, d],
        },
        ...extras.facts,
      ],
      notes: [...flatNotes(input), ...extras.notes],
      model: {
        kind: 'solid',
        vertices: [...vertices, ...bottom.vertices],
        faces: [
          ...bottom.faces,
          [0, 1, 5, 4],
          [2, 3, 7, 6],
          [3, 0, 4, 7],
          [1, 2, 6, 5],
          ...(lid ? [[4, 5, 6, 7]] : []),
        ],
        lines: segmentLines(vertices, [
          [0, 1, ['width']],
          [3, 2, ['width']],
          [4, 5, ['width']],
          [7, 6, ['width']],
          [1, 2, ['depth']],
          [0, 3, ['depth']],
          [5, 6, ['depth']],
          [4, 7, ['depth']],
          [0, 4, ['height']],
          [1, 5, ['height']],
          [2, 6, ['height']],
          [3, 7, ['height']],
        ]).concat(bottom.lines),
      },
    },
  };
};

/**
 * The cross-shaped box net for card: bottom in the middle, sides left and
 * right, front above, back below and the lid hanging off the back.
 */
const boxNet = (
  input: BuildInput,
  w: number,
  d: number,
  h: number,
  lid: boolean,
  hole: number | undefined,
): Piece => {
  const backEnd = 2 * h + d;
  // The bottom is the middle square.
  const opening =
    hole === undefined ? undefined : shift(circle(hole), h + w / 2, h + d / 2);
  const end = lid ? backEnd + d : backEnd;
  const lidEnd: Polyline = lid
    ? [
        [h + w, end],
        [h, end],
      ]
    : [];
  const outline: Polyline = [
    [h, 0],
    [h + w, 0],
    [h + w, h],
    [2 * h + w, h],
    [2 * h + w, h + d],
    [h + w, h + d],
    [h + w, backEnd],
    ...lidEnd,
    [h, backEnd],
    [h, h + d],
    [0, h + d],
    [0, h],
    [h, h],
  ];
  const indexOf = (x: number, y: number) =>
    outline.findIndex(([px, py]) => px === x && py === y);
  const tabs = [
    indexOf(h + w, 0),
    indexOf(h + w, h + d),
    indexOf(h, backEnd),
    indexOf(h, h),
    ...(lid
      ? [indexOf(h + w, backEnd), indexOf(h + w, end), indexOf(h, end)]
      : []),
  ];
  const lidJoin = (join: number) => (lid ? { join } : {});
  const folds: Array<Polyline> = [
    [
      [h, h],
      [h + w, h],
    ],
    [
      [h, h + d],
      [h + w, h + d],
    ],
    [
      [h, h],
      [h, h + d],
    ],
    [
      [h + w, h],
      [h + w, h + d],
    ],
    ...(lid
      ? [
          [
            [h, backEnd],
            [h + w, backEnd],
          ] as Polyline,
        ]
      : []),
  ];
  return makePiece({
    id: 'A',
    name: 'Box net',
    cut: 1,
    outline,
    // Corners 1 to 4 close the walls; with a lid, 5 to 7 close it on top.
    edges: [
      {
        keys: ['width'],
        points: [
          [h, 0],
          [h + w, 0],
        ],
        ...lidJoin(5),
      },
      {
        keys: ['width'],
        points: [
          [h, end],
          [h + w, end],
        ],
        ...lidJoin(5),
      },
      {
        keys: ['depth'],
        points: [
          [0, h],
          [0, h + d],
        ],
        ...lidJoin(6),
      },
      {
        keys: ['depth'],
        points: [
          [2 * h + w, h],
          [2 * h + w, h + d],
        ],
        ...lidJoin(7),
      },
      {
        keys: ['height'],
        points: [
          [h, 0],
          [h, h],
        ],
        join: 1,
      },
      {
        keys: ['height'],
        points: [
          [h + w, 0],
          [h + w, h],
        ],
        join: 2,
      },
      {
        keys: ['height'],
        points: [
          [0, h],
          [h, h],
        ],
        join: 1,
      },
      {
        keys: ['height'],
        points: [
          [h + w, h],
          [2 * h + w, h],
        ],
        join: 2,
      },
      {
        keys: [],
        points: [
          [h, h + d],
          [h, backEnd],
        ],
        join: 3,
      },
      {
        keys: [],
        points: [
          [0, h + d],
          [h, h + d],
        ],
        join: 3,
      },
      {
        keys: [],
        points: [
          [h + w, h + d],
          [h + w, backEnd],
        ],
        join: 4,
      },
      {
        keys: [],
        points: [
          [h + w, h + d],
          [2 * h + w, h + d],
        ],
        join: 4,
      },
      ...(lid
        ? [
            {
              keys: [],
              points: [
                [h, backEnd],
                [h, end],
              ] as Polyline,
              join: 6,
            },
            {
              keys: [],
              points: [
                [h + w, backEnd],
                [h + w, end],
              ] as Polyline,
              join: 7,
            },
          ]
        : []),
      ...(opening ? [openingEdge(opening)] : []),
    ],
    holes: opening ? [opening] : [],
    folds,
    tabs,
    seamMm: input.seamMm,
  });
};

const triangle = (base: number, altitude: number): Polyline => [
  [0, altitude],
  [base / 2, 0],
  [base, altitude],
];

export const pyramid = (input: BuildInput): BuildResult => {
  const { width, depth, height } = input.dims;
  const withBase = Boolean(input.options.base);
  const { hole, error } = bottomOpening(
    input,
    withBase,
    Math.min(width, depth) / 2,
    'base',
  );
  if (error) return error;
  const w = width + input.thicknessMm;
  const d = depth + input.thicknessMm;
  const h = (height * (w / width + d / depth)) / 2;
  const frontAltitude = Math.hypot(h, d / 2);
  const sideAltitude = Math.hypot(h, w / 2);
  const slantEdge = Math.hypot(h, w / 2, d / 2);
  const square = Math.abs(w - d) < 0.01;
  // Faces meet each other along 1 (and 2 when front and sides differ),
  // then sit on the base.
  const baseJoins = square ? [2] : [3, 4];
  const base: Array<FacePiece> = withBase
    ? [
        {
          name: 'Base',
          cut: 1,
          outline: rect(w, d),
          keys: [['width'], ['depth']],
          joins: baseJoins,
          tabs: isTabbed(input) ? [0, 1, 2, 3] : [],
          ...(hole === undefined
            ? {}
            : { hole: shift(circle(hole), w / 2, d / 2) }),
        },
      ]
    : [];
  const onBase = (join: number) => (withBase ? join : undefined);
  const pieces = isTabbed(input)
    ? [
        pyramidFan(input, w, d, slantEdge, withBase ? baseJoins : []),
        ...facePieces(input, base),
      ]
    : facePieces(input, [
        ...(square
          ? [
              {
                name: 'Faces',
                cut: 4,
                outline: triangle(w, frontAltitude),
                keys: [['height'], ['height'], ['width', 'depth']],
                joins: [1, 1, onBase(2)],
              },
            ]
          : [
              {
                name: 'Front and back',
                cut: 2,
                outline: triangle(w, frontAltitude),
                keys: [['height'], ['height'], ['width']],
                joins: [1, 2, onBase(3)],
              },
              {
                name: 'Sides',
                cut: 2,
                outline: triangle(d, sideAltitude),
                keys: [['height'], ['height'], ['depth']],
                joins: [2, 1, onBase(4)],
              },
            ]),
        ...base,
      ]);
  const relettered = pieces.map((piece, index) => ({
    ...piece,
    id: letter(index),
  }));
  const [x, z] = [width / 2, depth / 2];
  const vertices: Array<Vertex> = [
    [-x, 0, z],
    [x, 0, z],
    [x, 0, -z],
    [-x, 0, -z],
    [0, height, 0],
  ];
  const bottom = withBase
    ? bottomFace(vertices, [3, 2, 1, 0], hole)
    : { vertices: [], faces: [], lines: [] };
  const extras = openingExtras(hole);
  return {
    ok: true,
    pattern: {
      pieces: relettered,
      facts: [
        { label: 'Corner edge', lengths: [slantEdge] },
        { label: 'Front face height', lengths: [frontAltitude] },
        { label: 'Side face height', lengths: [sideAltitude] },
        ...extras.facts,
      ],
      notes: [...flatNotes(input), ...extras.notes],
      model: {
        kind: 'solid',
        vertices: [...vertices, ...bottom.vertices],
        faces: [...bottom.faces, [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]],
        lines: segmentLines(vertices, [
          [0, 1, ['width']],
          [3, 2, ['width']],
          [1, 2, ['depth']],
          [0, 3, ['depth']],
          [0, 4, ['height']],
          [1, 4, ['height']],
          [2, 4, ['height']],
          [3, 4, ['height']],
        ]).concat(bottom.lines),
      },
    },
  };
};

/** The four faces of a pyramid fanned out around the apex, for card. */
const pyramidFan = (
  input: BuildInput,
  w: number,
  d: number,
  slantEdge: number,
  baseJoins: Array<number>,
): Piece => {
  const chords = [w, d, w, d];
  const angles = chords.map(chord => 2 * Math.asin(chord / (2 * slantEdge)));
  const total = angles.reduce((sum, angle) => sum + angle, 0);
  const corners = [0, ...angles].map(
    (_, index) =>
      -total / 2 +
      angles.slice(0, index).reduce((sum, angle) => sum + angle, 0),
  );
  const rim = corners.map(angle => arc(slantEdge, angle, angle, 1)[0]);
  const apex = [0, 0] as const;
  const outline: Polyline = [apex, ...rim];
  return makePiece({
    id: 'A',
    name: 'Faces',
    cut: 1,
    outline,
    edges: [
      { keys: ['height'], points: [apex, rim[0]], join: 1 },
      { keys: ['height'], points: [rim[rim.length - 1], apex], join: 1 },
      ...chords.map((_, index) => {
        const join =
          baseJoins.length > 0
            ? baseJoins[index % baseJoins.length]
            : undefined;
        return {
          keys: [index % 2 === 0 ? 'width' : 'depth'],
          points: [rim[index], rim[index + 1]],
          ...(join === undefined ? {} : { join }),
        };
      }),
    ],
    folds: rim.slice(1, -1).map(point => [apex, point]),
    notches: chords.map((_, index) =>
      notch(rim[index], rim[index + 1], 0.5, outline),
    ),
    tabs: [outline.length - 1],
    seamMm: input.seamMm,
  });
};

export const prism = (input: BuildInput): BuildResult => {
  const { sides, face, length } = input.dims;
  const ends = Boolean(input.options.ends);
  const inradius = face / (2 * Math.tan(Math.PI / sides));
  const { hole, error } = bottomOpening(input, ends, inradius, 'prism');
  if (error) return error;
  const midFace =
    2 * (inradius + input.thicknessMm / 2) * Math.tan(Math.PI / sides);
  const capSide = input.material.join === 'butt' ? face : midFace;
  const cap: FacePiece = {
    name: 'End caps',
    cut: 2,
    outline: regularPolygon(sides, capSide),
    keys: [['face']],
    joins: [2],
    tabs: isTabbed(input) ? range(sides) : [],
  };
  // A bottom cap with a head opening no longer matches the top one.
  const endCaps: Array<FacePiece> = !ends
    ? []
    : hole === undefined
      ? [cap]
      : [
          { ...cap, name: 'Top cap', cut: 1 },
          { ...cap, name: 'Bottom cap', cut: 1, hole: circle(hole) },
        ];
  const pieces = isTabbed(input)
    ? [
        prismStrip(input, sides, midFace, length, ends),
        ...facePieces(input, endCaps),
      ]
    : facePieces(input, [
        {
          name: 'Faces',
          cut: sides,
          outline: rect(midFace, length),
          keys: [['face'], ['length', 'seam']],
          // Faces join side to side along 1; the caps go on along 2.
          joins: [ends ? 2 : undefined, 1],
        },
        ...endCaps,
      ]);
  const relettered = pieces.map((piece, index) => ({
    ...piece,
    id: letter(index),
  }));
  const circumradius = face / (2 * Math.sin(Math.PI / sides));
  const corner = (index: number, y: number): Vertex => {
    const angle = (TAU * index) / sides + Math.PI / sides;
    return [circumradius * Math.sin(angle), y, circumradius * Math.cos(angle)];
  };
  const vertices = [
    ...range(sides).map(index => corner(index, 0)),
    ...range(sides).map(index => corner(index, length)),
  ];
  const next = (index: number) => (index + 1) % sides;
  const bottom = ends
    ? bottomFace(vertices, range(sides).reverse(), hole)
    : { vertices: [], faces: [], lines: [] };
  const extras = openingExtras(hole);
  return {
    ok: true,
    pattern: {
      pieces: relettered,
      facts: [
        { label: 'Face', lengths: [midFace, length] },
        { label: 'Across the flats', lengths: [inradius * 2] },
        ...extras.facts,
      ],
      notes: [...flatNotes(input), ...extras.notes],
      model: {
        kind: 'solid',
        vertices: [...vertices, ...bottom.vertices],
        faces: [
          ...range(sides).map(index => [
            index,
            next(index),
            sides + next(index),
            sides + index,
          ]),
          ...bottom.faces,
          ...(ends ? [range(sides).map(index => sides + index)] : []),
        ],
        lines: segmentLines(vertices, [
          ...range(sides).map(
            index =>
              [index, next(index), ['face']] as [number, number, Array<string>],
          ),
          ...range(sides).map(
            index =>
              [sides + index, sides + next(index), ['face']] as [
                number,
                number,
                Array<string>,
              ],
          ),
          ...range(sides).map(
            index =>
              [index, sides + index, ['length', 'seam']] as [
                number,
                number,
                Array<string>,
              ],
          ),
        ]).concat(bottom.lines),
      },
    },
  };
};

/** Every face of the prism side by side with fold lines between, for card. */
const prismStrip = (
  input: BuildInput,
  sides: number,
  face: number,
  length: number,
  ends: boolean,
): Piece => {
  const capJoin = ends ? { join: 2 } : {};
  const xs = range(sides + 1).map(index => index * face);
  const top = xs.map(x => [x, 0] as const);
  const bottom = [...xs].reverse().map(x => [x, length] as const);
  const outline = [...top, ...bottom];
  return makePiece({
    id: 'A',
    name: 'Faces',
    cut: 1,
    outline,
    edges: [
      ...range(sides).flatMap(index => [
        { keys: ['face'], points: [top[index], top[index + 1]], ...capJoin },
        {
          keys: ['face'],
          points: shift([top[index], top[index + 1]], 0, length),
          ...capJoin,
        },
      ]),
      { keys: ['length', 'seam'], points: [top[0], [0, length]], join: 1 },
      {
        keys: ['length', 'seam'],
        points: [top[sides], [xs[sides], length]],
        join: 1,
      },
    ],
    folds: xs.slice(1, -1).map(x => [
      [x, 0],
      [x, length],
    ]),
    notches: range(sides).flatMap(index => [
      notch(top[index], top[index + 1], 0.5, outline),
    ]),
    tabs: [sides],
    seamMm: input.seamMm,
  });
};

const MIN_TAPER_MM = 1;

export const taperedPrism = (input: BuildInput): BuildResult => {
  const { sides, top, bottom, height } = input.dims;
  if (Math.abs(top - bottom) < MIN_TAPER_MM)
    return {
      ok: false,
      field: 'top',
      message:
        'Top and bottom faces are the same width, so this is a prism. Use the Prism pattern instead.',
    };
  const ends = Boolean(input.options.ends);
  const toInradius = (face: number) => face / (2 * Math.tan(Math.PI / sides));
  const { hole, error } = bottomOpening(
    input,
    ends,
    toInradius(bottom),
    'bottom',
  );
  if (error) return error;
  const toFace = (inradius: number) => 2 * inradius * Math.tan(Math.PI / sides);
  const wideIsBottom = bottom > top;
  const wide = toInradius(Math.max(top, bottom));
  const narrow = toInradius(Math.min(top, bottom));
  const faceHeight = Math.hypot(height, wide - narrow);
  // A slanted face moved half the thickness along its normal, as on a cone.
  const offset = ((input.thicknessMm / 2) * faceHeight) / height;
  const midWide = toFace(wide + offset);
  const midNarrow = toFace(narrow + offset);
  const wideKey = wideIsBottom ? 'bottom' : 'top';
  const narrowKey = wideIsBottom ? 'top' : 'bottom';
  const insideCap = input.material.join === 'butt';
  // Faces join side to side along 1; the top cap goes on along 2, the bottom 3.
  const capJoin = (key: string) => (ends ? (key === 'top' ? 2 : 3) : undefined);
  const capFor = (
    face: number,
    midFace: number,
    key: string,
    name: string,
  ): FacePiece => ({
    name,
    cut: 1,
    outline: regularPolygon(sides, insideCap ? face : midFace),
    keys: [[key]],
    joins: [capJoin(key)],
    tabs: isTabbed(input) ? range(sides) : [],
    ...(key === 'bottom' && hole !== undefined ? { hole: circle(hole) } : {}),
  });
  const caps: Array<FacePiece> = ends
    ? [
        capFor(
          bottom,
          wideIsBottom ? midWide : midNarrow,
          'bottom',
          'Bottom cap',
        ),
        capFor(top, wideIsBottom ? midNarrow : midWide, 'top', 'Top cap'),
      ]
    : [];
  const trapezoid: Polyline = [
    [(midWide - midNarrow) / 2, 0],
    [(midWide + midNarrow) / 2, 0],
    [midWide, faceHeight],
    [0, faceHeight],
  ];
  const pieces = isTabbed(input)
    ? [
        taperedStrip(input, sides, midWide, midNarrow, faceHeight, {
          wideKey,
          narrowKey,
          wideJoin: capJoin(wideKey),
          narrowJoin: capJoin(narrowKey),
        }),
        ...facePieces(input, caps),
      ]
    : facePieces(input, [
        {
          name: 'Faces',
          cut: sides,
          // Narrow end up, so the face reads the way it stands.
          outline: trapezoid,
          keys: [
            [narrowKey],
            ['height', 'seam'],
            [wideKey],
            ['height', 'seam'],
          ],
          joins: [capJoin(narrowKey), 1, capJoin(wideKey), 1],
        },
        ...caps,
      ]);
  const relettered = pieces.map((piece, index) => ({
    ...piece,
    id: letter(index),
  }));
  const circumradius = (face: number) => face / (2 * Math.sin(Math.PI / sides));
  const corner = (index: number, y: number, face: number): Vertex => {
    const angle = (TAU * index) / sides + Math.PI / sides;
    const radius = circumradius(face);
    return [radius * Math.sin(angle), y, radius * Math.cos(angle)];
  };
  const vertices = [
    ...range(sides).map(index => corner(index, 0, bottom)),
    ...range(sides).map(index => corner(index, height, top)),
  ];
  const next = (index: number) => (index + 1) % sides;
  const cornerEdge = Math.hypot(
    height,
    circumradius(midWide) - circumradius(midNarrow),
  );
  const bottomCap = ends
    ? bottomFace(vertices, range(sides).reverse(), hole)
    : { vertices: [], faces: [], lines: [] };
  const extras = openingExtras(hole);
  return {
    ok: true,
    pattern: {
      pieces: relettered,
      facts: [
        { label: 'Face', lengths: [midWide, midNarrow, faceHeight] },
        { label: 'Corner edge', lengths: [cornerEdge] },
        {
          label: 'Across the flats',
          lengths: [2 * toInradius(bottom), 2 * toInradius(top)],
        },
        ...extras.facts,
      ],
      notes: [...flatNotes(input), ...extras.notes],
      model: {
        kind: 'solid',
        vertices: [...vertices, ...bottomCap.vertices],
        faces: [
          ...range(sides).map(index => [
            index,
            next(index),
            sides + next(index),
            sides + index,
          ]),
          ...bottomCap.faces,
          ...(ends ? [range(sides).map(index => sides + index)] : []),
        ],
        lines: segmentLines(vertices, [
          ...range(sides).map(
            index =>
              [index, next(index), ['bottom']] as [
                number,
                number,
                Array<string>,
              ],
          ),
          ...range(sides).map(
            index =>
              [sides + index, sides + next(index), ['top']] as [
                number,
                number,
                Array<string>,
              ],
          ),
          ...range(sides).map(
            index =>
              [index, sides + index, ['height', 'seam']] as [
                number,
                number,
                Array<string>,
              ],
          ),
        ]).concat(bottomCap.lines),
      },
    },
  };
};

/**
 * Every face of the tapered prism fanned out around the point where its
 * corner edges would meet, with fold lines between, for card.
 */
const taperedStrip = (
  input: BuildInput,
  sides: number,
  wide: number,
  narrow: number,
  faceHeight: number,
  {
    wideKey,
    narrowKey,
    wideJoin,
    narrowJoin,
  }: {
    wideKey: string;
    narrowKey: string;
    wideJoin?: number;
    narrowJoin?: number;
  },
): Piece => {
  const joinOn = (join?: number) => (join === undefined ? {} : { join });
  // Each face is the bottom of an isosceles triangle with its tip at the apex.
  const halfDiff = (wide - narrow) / 2;
  const outerCorner =
    Math.hypot(faceHeight, halfDiff) * (wide / (wide - narrow));
  const innerCorner = (outerCorner * narrow) / wide;
  const step = 2 * Math.asin(wide / (2 * outerCorner));
  const angles = range(sides + 1).map(
    index => -(step * sides) / 2 + index * step,
  );
  const outerRim = angles.map(angle => arc(outerCorner, angle, angle, 1)[0]);
  const innerRim = angles.map(angle => arc(innerCorner, angle, angle, 1)[0]);
  const outline: Polyline = [...outerRim, ...[...innerRim].reverse()];
  return makePiece({
    id: 'A',
    name: 'Faces',
    cut: 1,
    outline,
    edges: [
      ...range(sides).flatMap(index => [
        {
          keys: [wideKey],
          points: [outerRim[index], outerRim[index + 1]],
          ...joinOn(wideJoin),
        },
        {
          keys: [narrowKey],
          points: [innerRim[index], innerRim[index + 1]],
          ...joinOn(narrowJoin),
        },
      ]),
      {
        keys: ['height', 'seam'],
        points: [innerRim[0], outerRim[0]],
        join: 1,
      },
      {
        keys: ['height', 'seam'],
        points: [outerRim[sides], innerRim[sides]],
        join: 1,
      },
    ],
    folds: range(sides - 1).map(index => [
      innerRim[index + 1],
      outerRim[index + 1],
    ]),
    notches: range(sides).map(index =>
      notch(outerRim[index], outerRim[index + 1], 0.5, outline),
    ),
    tabs: [sides],
    seamMm: input.seamMm,
  });
};
