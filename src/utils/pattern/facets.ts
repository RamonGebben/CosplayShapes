import {
  degrees,
  insetPolygon,
  letter,
  makePiece,
  notch,
  range,
} from './geometry';
import type {
  BuildInput,
  FaceMark,
  ModelLine,
  ModelSpec,
  PatternEdge,
  Piece,
  Point,
  Polyline,
} from './types';

export type Vertex = readonly [number, number, number];

/** One flat face of a faceted solid. */
export interface Facet {
  /** Indices into the solid's vertices, anticlockwise seen from outside. */
  corners: Array<number>;
  /** The piece's name, such as "Top facets". */
  name: string;
  /**
   * Which band of the solid it's in; only whether two match counts. Pieces
   * with tabs keep their bands apart, so every seam ends up with exactly one
   * tab.
   */
  ring: number;
  /**
   * A face the others sit on, such as a flat back: its edges are cut straight
   * down and theirs are bevelled to sit flat on top of it, rather than both
   * meeting halfway. A shallow facet can't meet a flat back halfway in foam.
   */
  seat?: boolean;
  /**
   * A face left open, such as a lantern's opening: it gets no piece and its
   * edges no join. Its neighbours' edges round it are bevelled to lie in its
   * plane, so the rim sits flat on a table, unless that's steeper than foam
   * can be cut.
   */
  open?: boolean;
  /**
   * Guide text for the face, such as a die's number. Faces marked
   * differently never share a piece, and a net marks each face with it.
   */
  mark?: string;
}

/** A closed solid made of flat faces, every edge shared by exactly two. */
export interface FacetedSolid {
  vertices: Array<Vertex>;
  facets: Array<Facet>;
  /** The measurements the edge between two vertices shows. */
  edgeKeys: (from: number, to: number) => Array<string>;
}

export type FacetResult =
  | {
      ok: true;
      pieces: Array<Piece>;
      model: ModelSpec;
      /** The steepest bevel on any edge, either way, in degrees. */
      largestBevel: number;
      /** Whether a face is a seat the others are bevelled to sit on. */
      seated: boolean;
    }
  | { ok: false; field: string; message: string };

const add3 = (a: Vertex, b: Vertex): Vertex => [
  a[0] + b[0],
  a[1] + b[1],
  a[2] + b[2],
];
const sub3 = (a: Vertex, b: Vertex): Vertex => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
];
const scale3 = (a: Vertex, factor: number): Vertex => [
  a[0] * factor,
  a[1] * factor,
  a[2] * factor,
];
const dot3 = (a: Vertex, b: Vertex) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a: Vertex, b: Vertex): Vertex => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const length3 = (a: Vertex) => Math.sqrt(dot3(a, a));
const unit3 = (a: Vertex) => scale3(a, 1 / (length3(a) || 1));

/** A face's outward normal (Newell's method), for corners wound outwards. */
const faceNormal = (points: Array<Vertex>) =>
  unit3(
    points.reduce<Vertex>(
      (sum, point, index) =>
        add3(sum, cross3(point, points[(index + 1) % points.length])),
      [0, 0, 0],
    ),
  );

/**
 * A face on paper as seen from outside, with "up" on the solid pointing up
 * the page so a piece reads the way it stands. A level face, such as a flat
 * back, sits with its front edge at the bottom of the page.
 */
const flatten = (points: Array<Vertex>, normal: Vertex): Polyline => {
  const onFace = (direction: Vertex) =>
    sub3(direction, scale3(normal, dot3(direction, normal)));
  const lifted = onFace([0, 1, 0]);
  const up = unit3(length3(lifted) > 1e-6 ? lifted : onFace([0, 0, -1]));
  const right = cross3(up, normal);
  const [origin] = points;
  return points.map(point => {
    const offset = sub3(point, origin);
    return [dot3(offset, right), -dot3(offset, up)] as const;
  });
};

const distance = ([ax, ay]: Point, [bx, by]: Point) =>
  Math.hypot(bx - ax, by - ay);

/** The angle inside a polygon at each corner, in radians. */
const cornerAngles = (polygon: Polyline) =>
  polygon.map((point, index) => {
    const before = polygon[(index - 1 + polygon.length) % polygon.length];
    const after = polygon[(index + 1) % polygon.length];
    const [ax, ay] = [before[0] - point[0], before[1] - point[1]];
    const [bx, by] = [after[0] - point[0], after[1] - point[1]];
    const cos = (ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by));
    return Math.acos(Math.max(-1, Math.min(1, cos)));
  });

interface Shaped {
  outline: Polyline;
  lengths: Array<number>;
  angles: Array<number>;
  bevels: Array<number>;
}

/** The steepest rim bevel, either way, in degrees, that foam can be cut at. */
const STEEPEST_RIM = 60;

/** Closer than this, in mm or degrees, counts as the same. */
const SAME_MM = 0.01;
const SAME_ANGLE = 0.0005;
const SAME_DEGREES = 0.05;

const mod = (value: number, by: number) => ((value % by) + by) % by;

/**
 * How a face's edges land on a piece's, as the piece edge for each face
 * edge, or undefined when they aren't the same shape. Mirrored, the face is
 * the piece turned over.
 */
const matchEdges = (face: Shaped, piece: Shaped, mirrored: boolean) => {
  const count = face.lengths.length;
  if (piece.lengths.length !== count) return undefined;
  return range(count)
    .map(shift =>
      range(count).map(edge =>
        mirrored ? mod(shift - edge, count) : mod(edge + shift, count),
      ),
    )
    .find(map =>
      map.every((to, edge) => {
        // Turned over, an edge runs the other way: it starts where the
        // piece's edge ends.
        const corner = mirrored ? mod(to + 1, count) : to;
        return (
          Math.abs(face.lengths[edge] - piece.lengths[to]) < SAME_MM &&
          Math.abs(face.bevels[edge] - piece.bevels[to]) < SAME_DEGREES &&
          Math.abs(face.angles[edge] - piece.angles[corner]) < SAME_ANGLE
        );
      }),
    );
};

interface Member {
  face: number;
  /** The piece edge each of the face's edges is cut from. */
  map: Array<number>;
  mirrored: boolean;
}

interface Group {
  members: Array<Member>;
}

/**
 * Faces of the same size and shape share one piece, cut once for each.
 * Turned-over twins join it too unless `strict`, and so do faces from
 * another band: with tabs, both would put a tab on the wrong side. Faces
 * marked differently never share. Only the faces listed are grouped.
 */
const groupFaces = (
  shaped: Array<Shaped>,
  facets: Array<Facet>,
  merge: 'all' | 'strict' | 'none',
  faces: Array<number>,
) =>
  faces.reduce<Array<Group>>((groups, index) => {
    const face = shaped[index];
    const found =
      merge === 'none'
        ? undefined
        : groups
            .map(group => {
              const first = group.members[0].face;
              if (facets[first].mark !== facets[index].mark) return undefined;
              if (
                merge === 'strict' &&
                facets[first].ring !== facets[index].ring
              )
                return undefined;
              const direct = matchEdges(face, shaped[first], false);
              if (direct) return { group, map: direct, mirrored: false };
              const turned =
                merge === 'all'
                  ? matchEdges(face, shaped[first], true)
                  : undefined;
              return turned
                ? { group, map: turned, mirrored: true }
                : undefined;
            })
            .find(match => match !== undefined);
    if (found) {
      found.group.members.push({
        face: index,
        map: found.map,
        mirrored: found.mirrored,
      });
      return groups;
    }
    return [
      ...groups,
      {
        members: [
          { face: index, map: range(face.lengths.length), mirrored: false },
        ],
      },
    ];
  }, []);

interface Seam {
  from: number;
  to: number;
  sides: Array<{ face: number; edge: number }>;
}

/** Every edge of the solid, with the two faces that meet along it. */
const seamsOf = (facets: Array<Facet>) => {
  const found = new Map<string, Seam>();
  facets.forEach(({ corners }, face) =>
    corners.forEach((from, edge) => {
      const to = corners[(edge + 1) % corners.length];
      const key = from < to ? `${from}-${to}` : `${to}-${from}`;
      const seam = found.get(key) ?? { from, to, sides: [] };
      seam.sides.push({ face, edge });
      found.set(key, seam);
    }),
  );
  const seams = [...found.values()];
  if (seams.some(seam => seam.sides.length !== 2))
    throw new Error('A faceted solid needs every edge shared by two faces.');
  return seams;
};

/** Merges sets of keys, keeping the first key of each set as its name. */
const unionFind = (keys: Array<string>) => {
  const parent = new Map(keys.map(key => [key, key]));
  const find = (key: string): string => {
    const up = parent.get(key) ?? key;
    if (up === key) return key;
    const root = find(up);
    parent.set(key, root);
    return root;
  };
  const union = (a: string, b: string) => {
    const [ra, rb] = [find(a), find(b)];
    if (ra === rb) return;
    // The earlier key stays the name, so numbering follows piece order.
    const [first, second] =
      keys.indexOf(ra) < keys.indexOf(rb) ? [ra, rb] : [rb, ra];
    parent.set(second, first);
  };
  return { find, union };
};

/**
 * Which piece edges get a glue tab, so every seam has exactly one: a seam's
 * two edges take turns. Undefined when that can't work, as when an edge is
 * glued to its own copy.
 */
const assignTabs = (
  keys: Array<string>,
  pairs: Array<readonly [string, string]>,
) => {
  const neighbours = new Map<string, Array<string>>(keys.map(key => [key, []]));
  pairs.forEach(([a, b]) => {
    neighbours.get(a)?.push(b);
    neighbours.get(b)?.push(a);
  });
  const tabbed = new Map<string, boolean>();
  // Gives an edge its turn, then its partners the other; false on a clash.
  const spread = (key: string, tab: boolean): boolean => {
    if (tabbed.has(key)) return tabbed.get(key) === tab;
    tabbed.set(key, tab);
    return (neighbours.get(key) ?? []).every(other => spread(other, !tab));
  };
  // The first edge of each run gets the tab: the top band's, before the back.
  const fits = keys.every(key => tabbed.has(key) || spread(key, true));
  return fits ? tabbed : undefined;
};

/** How far a point is from the nearest edge of a polygon. */
const edgeClearance = (polygon: Polyline, [px, py]: Point) =>
  Math.min(
    ...polygon.map(([ax, ay], index) => {
      const [bx, by] = polygon[(index + 1) % polygon.length];
      const [dx, dy] = [bx - ax, by - ay];
      const t = Math.max(
        0,
        Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)),
      );
      return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
    }),
  );

/** A face's guide text, sized to sit well inside the face. */
const faceMark = (text: string, outline: Polyline, at: Point): FaceMark => ({
  text,
  at,
  size: edgeClearance(outline, at) * 0.7,
});

const TOO_THICK = {
  ok: false,
  field: 'thickness',
  message:
    'The material is too thick for facets this small. Use thinner material, fewer facets or a bigger shape.',
} as const;

/**
 * Cuts a faceted solid into a piece per facet, as for a gem. Facets of the
 * same size and shape share a piece. Every edge carries its join number,
 * and for foam and Worbla the bevel that lets two facets meet in a crisp
 * line, signed: positive slopes in under the piece, negative out past it.
 * The pieces are the outside faces: the bevels take up the thickness.
 */
export const facetPieces = (
  input: BuildInput,
  { vertices, facets, edgeKeys }: FacetedSolid,
): FacetResult => {
  const butt = input.material.join === 'butt';
  const tabbed = input.material.join === 'tabbed';
  const normals = facets.map(({ corners }) =>
    faceNormal(corners.map(index => vertices[index])),
  );
  const seams = seamsOf(facets);
  const bevelOf = new Map<string, number>(
    seams.flatMap(seam => {
      const [a, b] = seam.sides;
      const between = Math.acos(
        Math.max(-1, Math.min(1, dot3(normals[a.face], normals[b.face]))),
      );
      // Folding inwards, b's far corners stand in front of a's plane.
      const far = facets[b.face].corners.find(
        corner => corner !== seam.from && corner !== seam.to,
      ) as number;
      const inward =
        dot3(normals[a.face], sub3(vertices[far], vertices[seam.from])) >
        SAME_MM;
      const seated = inward
        ? undefined
        : seam.sides.find(
            side => facets[side.face].seat || facets[side.face].open,
          );
      // Meeting halfway, each edge takes half the turn between the faces:
      // sloping in under the piece where they fold out, and out past the
      // cut line, a negative angle, where they fold in. On a seat, the seat
      // is cut square and the other edge takes the rest. Round an opening
      // the edge is cut along the open face's plane, so the rim sits flat:
      // out past the cut line where the walls lean out from it.
      const bevelFor = (face: number) => {
        if (!seated) return ((inward ? -1 : 1) * degrees(between)) / 2;
        if (face === seated.face) return 0;
        const flat = degrees(between) - 90;
        if (facets[seated.face].open)
          return Math.abs(flat) > STEEPEST_RIM ? 0 : flat;
        return Math.max(0, flat);
      };
      return seam.sides.map(
        side => [`${side.face}:${side.edge}`, bevelFor(side.face)] as const,
      );
    }),
  );
  const shaped = facets.map(({ corners }, face): Shaped => {
    const outline = flatten(
      corners.map(index => vertices[index]),
      normals[face],
    );
    return {
      outline,
      lengths: outline.map((point, index) =>
        distance(point, outline[(index + 1) % outline.length]),
      ),
      angles: cornerAngles(outline),
      bevels: corners.map((_, edge) => bevelOf.get(`${face}:${edge}`) ?? 0),
    };
  });
  const cutFaces = range(facets.length).filter(face => !facets[face].open);
  const largestBevel = Math.max(
    ...cutFaces.flatMap(face => shaped[face].bevels.map(Math.abs)),
  );
  if (butt && input.thicknessMm > 0) {
    const tooThin = cutFaces.some(face => {
      const { outline, bevels } = shaped[face];
      return (
        // Each edge moves in by the thickness times its bevel's tangent,
        // or out for a negative one: a piece with no inside face left
        // can't be cut.
        insetPolygon(
          outline,
          bevels.map(
            bevel => input.thicknessMm * Math.tan((bevel * Math.PI) / 180),
          ),
        ) === undefined
      );
    });
    if (tooThin) return TOO_THICK;
  }

  const layout = (merge: 'all' | 'strict' | 'none') => {
    const groups = groupFaces(shaped, facets, merge, cutFaces);
    const groupOf = new Map(
      groups.flatMap((group, index) =>
        group.members.map(member => [member.face, { index, member }] as const),
      ),
    );
    const edgeKey = (face: number, edge: number) => {
      const { index, member } = groupOf.get(face) as {
        index: number;
        member: Member;
      };
      return `${index}:${member.map[edge]}`;
    };
    const keys = groups.flatMap((group, index) =>
      shaped[group.members[0].face].lengths.map(
        (_, edge) => `${index}:${edge}`,
      ),
    );
    // An open face's edges are rims, joined to nothing.
    const pairs = seams
      .filter(({ sides }) => sides.every(side => !facets[side.face].open))
      .map(
        ({ sides: [a, b] }) =>
          [edgeKey(a.face, a.edge), edgeKey(b.face, b.edge)] as const,
      );
    const tabs = tabbed ? assignTabs(keys, pairs) : new Map<string, boolean>();
    return { groups, keys, pairs, tabs };
  };
  const tried = layout(tabbed ? 'strict' : 'all');
  const { groups, keys, pairs, tabs } =
    tried.tabs === undefined ? layout('none') : tried;

  const joins = unionFind(keys);
  pairs.forEach(([a, b]) => joins.union(a, b));
  const paired = new Set(pairs.flat());
  const numbers = keys.reduce<Map<string, number>>((found, key) => {
    if (!paired.has(key)) return found;
    const root = joins.find(key);
    if (!found.has(root)) found.set(root, found.size + 1);
    return found;
  }, new Map());

  const pieces = groups.map((group, index): Piece => {
    const first = group.members[0].face;
    const { outline, bevels } = shaped[first];
    const { corners } = facets[first];
    const names = [
      ...new Set(group.members.map(({ face }) => facets[face].name)),
    ];
    const flipped = group.members.filter(member => member.mirrored).length;
    const edges = outline.map((point, edge): PatternEdge => {
      const key = `${index}:${edge}`;
      return {
        keys: edgeKeys(corners[edge], corners[(edge + 1) % corners.length]),
        points: [point, outline[(edge + 1) % outline.length]],
        join: paired.has(key) ? numbers.get(joins.find(key)) : undefined,
        ...(butt ? { bevel: bevels[edge] } : {}),
      };
    });
    const centroid: Point = [
      outline.reduce((sum, [x]) => sum + x, 0) / outline.length,
      outline.reduce((sum, [, y]) => sum + y, 0) / outline.length,
    ];
    return makePiece({
      id: letter(index),
      name: names.length === 1 ? names[0] : 'Facets',
      cut: group.members.length,
      flipped,
      outline,
      edges,
      notches: outline.map((point, edge) =>
        notch(point, outline[(edge + 1) % outline.length], 0.5, outline),
      ),
      tabs: range(outline.length).filter(edge =>
        Boolean(tabs?.get(`${index}:${edge}`)),
      ),
      seamMm: input.seamMm,
      label: centroid,
    });
  });

  const lines: Array<ModelLine> = seams.map(({ from, to }) => ({
    keys: edgeKeys(from, to),
    points: [vertices[from], vertices[to]],
  }));
  return {
    ok: true,
    pieces,
    model: {
      kind: 'solid',
      vertices,
      faces: cutFaces.map(face => facets[face].corners),
      lines,
    },
    largestBevel,
    seated: facets.some(facet => facet.seat),
  };
};

type Placed = Array<Point>;

/** A seam's two sides, keyed by face and edge. */
const sideKey = (face: number, edge: number) => `${face}:${edge}`;

/**
 * Turns and moves a face's outline so its edge `from` to `to` lands on the
 * points given, the way a face folds out flat beside its neighbour.
 */
const placeOnto = (
  outline: Polyline,
  [from, to]: readonly [number, number],
  [start, end]: readonly [Point, Point],
): Placed => {
  const [a, b] = [outline[from], outline[to]];
  const turn =
    Math.atan2(end[1] - start[1], end[0] - start[0]) -
    Math.atan2(b[1] - a[1], b[0] - a[0]);
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return outline.map(([x, y]) => {
    const [dx, dy] = [x - a[0], y - a[1]];
    return [start[0] + dx * cos - dy * sin, start[1] + dx * sin + dy * cos];
  });
};

/**
 * Whether two convex polygons overlap by more than a hair, by looking for a
 * line between them along any of their edges (separating axes). Touching
 * along an edge or at a corner doesn't count.
 */
const overlaps = (a: Placed, b: Placed) =>
  [a, b].every(polygon =>
    polygon.every((point, index) => {
      const next = polygon[(index + 1) % polygon.length];
      const axis: Point = [next[1] - point[1], point[0] - next[0]];
      const span = (shape: Placed) =>
        shape.map(([x, y]) => x * axis[0] + y * axis[1]);
      const [sa, sb] = [span(a), span(b)];
      const gap = Math.max(
        Math.min(...sb) - Math.max(...sa),
        Math.min(...sa) - Math.max(...sb),
      );
      return gap < -SAME_MM * Math.hypot(axis[0], axis[1]);
    }),
  );

/**
 * Unfolds a solid of convex faces into one flat net for card: the faces
 * spread out from `root`, each folded out beside the first face it can
 * reach, with a fold line along every edge still joined. The edges cut
 * apart carry join numbers and every pair one glue tab. Open faces are left
 * out and their edges become plain rims. Undefined when the faces would
 * land on each other.
 */
export const facetNet = (
  input: BuildInput,
  { vertices, facets, edgeKeys }: FacetedSolid,
  root: number,
): Piece | undefined => {
  const outlines = facets.map(({ corners }) => {
    const points = corners.map(index => vertices[index]);
    return flatten(points, faceNormal(points));
  });
  const seams = seamsOf(facets);
  const partner = new Map(
    seams.flatMap(({ sides: [a, b] }) => [
      [sideKey(a.face, a.edge), b] as const,
      [sideKey(b.face, b.edge), a] as const,
    ]),
  );
  const placed = new Map<number, Placed>([[root, outlines[root]]]);
  // Which edge of each placed face leads to which face folded out from it.
  const children = new Map<string, { face: number; edge: number }>();
  const queue = [root];
  while (queue.length > 0) {
    const face = queue.shift() as number;
    const at = placed.get(face) as Placed;
    facets[face].corners.forEach((_, edge) => {
      const other = partner.get(sideKey(face, edge));
      if (!other || facets[other.face].open || placed.has(other.face)) return;
      const count = facets[other.face].corners.length;
      // The neighbour runs along the shared edge the other way.
      placed.set(
        other.face,
        placeOnto(
          outlines[other.face],
          [other.edge, (other.edge + 1) % count],
          [at[(edge + 1) % at.length], at[edge]],
        ),
      );
      children.set(sideKey(face, edge), other);
      queue.push(other.face);
    });
  }
  const shapes = [...placed.values()];
  const clash = shapes.some((shape, index) =>
    shapes.slice(index + 1).some(other => overlaps(shape, other)),
  );
  if (clash) return undefined;

  // Round the net's edge: each face's edges in turn, stepping out into
  // every face folded from it and back.
  const rim: Array<{ face: number; edge: number }> = [];
  const walk = (face: number, entry?: number) => {
    const count = facets[face].corners.length;
    range(entry === undefined ? count : count - 1)
      .map(step => (entry === undefined ? step : (entry + 1 + step) % count))
      .forEach(edge => {
        const child = children.get(sideKey(face, edge));
        if (child) walk(child.face, child.edge);
        else rim.push({ face, edge });
      });
  };
  walk(root);

  const pointOf = (face: number, corner: number) => {
    const shape = placed.get(face) as Placed;
    return shape[corner % shape.length];
  };
  const outline = rim.map(({ face, edge }) => pointOf(face, edge));
  const joinOf = new Map<string, number>();
  const tabs: Array<number> = [];
  const edges = rim.map(({ face, edge }, index): PatternEdge => {
    const { corners } = facets[face];
    const other = partner.get(sideKey(face, edge));
    const glued = other && !facets[other.face].open;
    const key = glued ? sideKey(other.face, other.edge) : undefined;
    // The first edge of a pair met round the rim takes the number and tab.
    const known = key === undefined ? undefined : joinOf.get(key);
    const join = glued ? (known ?? joinOf.size + 1) : undefined;
    if (glued && known === undefined) {
      joinOf.set(sideKey(face, edge), join as number);
      tabs.push(index);
    }
    return {
      keys: edgeKeys(corners[edge], corners[(edge + 1) % corners.length]),
      points: [outline[index], outline[(index + 1) % outline.length]],
      ...(join === undefined ? {} : { join }),
    };
  });
  const folds = [...children.entries()].map(([key]): Polyline => {
    const [face, edge] = key.split(':').map(Number);
    return [pointOf(face, edge), pointOf(face, edge + 1)];
  });
  const centre = (shape: Placed): Point => [
    shape.reduce((sum, [x]) => sum + x, 0) / shape.length,
    shape.reduce((sum, [, y]) => sum + y, 0) / shape.length,
  ];
  const faceMarks = [...placed.entries()].flatMap(([face, shape]) => {
    const { mark } = facets[face];
    return mark === undefined ? [] : [faceMark(mark, shape, centre(shape))];
  });
  return makePiece({
    id: 'A',
    name: 'Net',
    cut: 1,
    outline,
    edges,
    folds,
    notches: outline.map((point, index) =>
      notch(point, outline[(index + 1) % outline.length], 0.5, outline),
    ),
    tabs,
    seamMm: input.seamMm,
    label: centre(placed.get(root) as Placed),
    faceMarks,
  });
};
