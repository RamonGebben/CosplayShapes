import { describe, expect, it } from 'vitest';
import { getMaterial, type MaterialId } from '~/utils/materials';
import { buildPattern, type PatternEdge, type Piece } from '.';
import { dieEdge, dieFrontView, type DieFaces } from './polyhedronDie';

const build = ({
  faces = '12',
  size = 150,
  measure = 'across',
  open = false,
  numbers = false,
  material = 'eva',
  thicknessMm = 0,
}: {
  faces?: DieFaces;
  size?: number;
  measure?: 'across' | 'edge';
  open?: boolean;
  numbers?: boolean;
  material?: MaterialId;
  thicknessMm?: number;
} = {}) => {
  const result = buildPattern('polyhedron-die', {
    dims: { size },
    options: { open, numbers },
    choices: { faces, measure },
    material: getMaterial(material),
    thicknessMm,
    seamMm: 0,
  });
  if (!result.ok) throw new Error(result.message);
  return result.pattern;
};

const lengthOf = ({ points: [a, b] }: PatternEdge) =>
  Math.hypot(b[0] - a[0], b[1] - a[1]);

const cutCount = (pieces: Array<Piece>) =>
  pieces.reduce((sum, piece) => sum + piece.cut, 0);

const joinCounts = (pieces: Array<Piece>) =>
  Map.groupBy(
    pieces.flatMap(piece =>
      piece.edges.flatMap(edge =>
        edge.join === undefined ? [] : Array(piece.cut).fill(edge.join),
      ),
    ),
    join => join,
  );

/**
 * The face numbers on separate pieces, which carry them in their names,
 * such as "Face 7", and leave the marks to the net.
 */
const marks = (pieces: Array<Piece>) =>
  pieces.flatMap(piece => {
    expect(piece.faceMarks).toBeUndefined();
    return piece.name.match(/^Face (\d+)$/)?.[1] ?? [];
  });

/**
 * How many pairs of a closed outline's edges cross each other, leaving out
 * edges that meet at a corner. A cut line that crosses itself can't be cut.
 */
const crossings = (outline: Array<readonly [number, number]>) => {
  const edges = outline.map(
    (point, index) => [point, outline[(index + 1) % outline.length]] as const,
  );
  const side = (
    [ax, ay]: readonly [number, number],
    [bx, by]: readonly [number, number],
    [cx, cy]: readonly [number, number],
  ) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  return edges.reduce(
    (count, [a, b], i) =>
      count +
      edges.filter(([c, d], j) => {
        if (j <= i + 1 || (i === 0 && j === edges.length - 1)) return false;
        const eps = 1e-9;
        return (
          side(a, b, c) * side(a, b, d) < -eps &&
          side(c, d, a) * side(c, d, b) < -eps
        );
      }).length,
    0,
  );
};

const factOf = (pattern: ReturnType<typeof build>, label: string) =>
  pattern.facts.find(fact => fact.label === label)?.lengths ?? [];

/** The numbers on a die, lowest first. */
const numbering = (first: number, count: number) =>
  Array.from({ length: count }, (_, index) => first + index);

/**
 * Per count: the faces' corners, the edges, each edge length for a longest
 * edge 1 long, the bevels (half of 180° less the angle between faces),
 * across faces for a longest edge 1 long, the first number and what
 * opposite numbers add up to, and the bevels round an opening (90° less the
 * angle between the faces, square across the D10's right-angled zigzag).
 * The D10's kites have right angles at their
 * side corners, so across faces is the long edge.
 */
const SOLIDS = [
  {
    faces: '10',
    corners: 4,
    edges: 20,
    lengths: [1, 0.485868],
    bevels: [25.914, 45],
    across: 1,
    first: 0,
    total: 9,
    rimBevels: [-38.17, 0],
  },
  {
    faces: '12',
    corners: 5,
    edges: 30,
    lengths: [1],
    bevels: [31.717],
    across: 2.227033,
    first: 1,
    total: 13,
    rimBevels: [-26.565],
  },
  {
    faces: '20',
    corners: 3,
    edges: 30,
    lengths: [1],
    bevels: [20.905],
    across: 1.511523,
    first: 1,
    total: 21,
    rimBevels: [-48.19],
  },
] as const;

/** Whether a value is close to one of the values, as toBeCloseTo checks. */
const nearOneOf = (
  value: number,
  values: ReadonlyArray<number>,
  digits: number,
) => values.some(other => Math.abs(value - other) < 10 ** -digits / 2);

describe.each(SOLIDS)('polyhedron die, $faces faces', solid => {
  const count = Number(solid.faces);
  const { faces } = solid;

  it('measures across faces or along an edge', () => {
    expect(dieEdge(faces, 150, 'across')).toBeCloseTo(150 / solid.across, 4);
    expect(dieEdge(faces, 60, 'edge')).toBe(60);
    const [width, depth, height] = factOf(build({ faces }), 'Outside size');
    expect(height).toBeCloseTo(150, 6);
    expect(Math.max(width, depth)).toBeGreaterThan(150);
  });

  it('cuts one matching face for foam, its edges bevelled', () => {
    const { pieces, facts } = build({ faces });
    expect(pieces).toHaveLength(1);
    const [face] = pieces;
    expect(face.cut).toBe(count);
    expect(face.outline).toHaveLength(solid.corners);
    const edge = dieEdge(faces, 150, 'across');
    face.edges.forEach(side => {
      expect(nearOneOf(lengthOf(side) / edge, solid.lengths, 5)).toBe(true);
      expect(nearOneOf(side.bevel ?? 0, solid.bevels, 2)).toBe(true);
    });
    expect(facts).toContainEqual({
      label: 'Largest bevel',
      degrees: expect.closeTo(Math.max(...solid.bevels), 2),
    });
  });

  it('numbers every face, opposite faces always adding up to the same', () => {
    const { pieces, model } = build({ faces, numbers: true });
    expect(pieces).toHaveLength(count);
    expect(
      marks(pieces)
        .map(Number)
        .sort((a, b) => a - b),
    ).toEqual(numbering(solid.first, count));
    if (model.kind !== 'solid') throw new Error('Expected a solid model');
    // Seen from the middle, 75 mm up, each face's centre is its direction.
    const normalOf = (face: Array<number>) =>
      [0, 1, 2].map(
        axis =>
          face.reduce((sum, index) => sum + model.vertices[index][axis], 0) /
            face.length -
          (axis === 1 ? 75 : 0),
      );
    // Faces are listed in piece order, so face i carries piece i's number.
    const numbers = marks(pieces).map(Number);
    const normals = model.faces.map(normalOf);
    numbers.forEach((number, index) => {
      const opposite = normals.findIndex(
        other =>
          other[0] * normals[index][0] +
            other[1] * normals[index][1] +
            other[2] * normals[index][2] <
          -0.99 * Math.hypot(...other) * Math.hypot(...normals[index]),
      );
      expect(number + numbers[opposite]).toBe(solid.total);
    });
  });

  it('glues every edge to exactly one other on numbered faces', () => {
    const counts = joinCounts(build({ faces, numbers: true }).pieces);
    counts.forEach(edges => expect(edges).toHaveLength(2));
    expect(counts.size).toBe(solid.edges);
  });

  it('leaves the bottom face out, its edges free, when open', () => {
    const { pieces, model } = build({ faces, open: true, numbers: true });
    expect(cutCount(pieces)).toBe(count - 1);
    expect(marks(pieces)).not.toContain(String(solid.first + count - 1));
    const counts = joinCounts(pieces);
    expect(counts.size).toBe(solid.edges - solid.corners);
    counts.forEach(edges => expect(edges).toHaveLength(2));
    if (model.kind !== 'solid') throw new Error('Expected a solid model');
    expect(model.faces).toHaveLength(count - 1);
  });

  it.each([
    [{}],
    [{ numbers: true }],
    [{ open: true }],
    [{ open: true, numbers: true }],
  ])('folds up from one net for card, %o', options => {
    const { pieces } = build({ faces, material: 'paper', ...options });
    expect(pieces).toHaveLength(1);
    const [net] = pieces;
    expect(net.name).toBe('Net');
    const counts = joinCounts(pieces);
    counts.forEach(edges => expect(edges).toHaveLength(2));
    // One tab for each pair of edges glued together.
    expect((net.cutLine.length - net.outline.length) / 2).toBe(counts.size);
  });

  it('bevels the rim round an opening to sit flat on the table', () => {
    const { pieces } = build({ faces, open: true, numbers: true });
    // Cut along the open face's plane: 90° less the angle between the faces,
    // out past the cut line as the walls lean out from it.
    const rims = pieces
      .flatMap(piece => piece.edges)
      .filter(edge => edge.join === undefined)
      .map(edge => edge.bevel ?? 0);
    expect(rims).toHaveLength(solid.corners);
    rims.forEach(bevel =>
      expect(nearOneOf(bevel, solid.rimBevels, 2)).toBe(true),
    );
  });

  it.each([[{}], [{ open: true }], [{ numbers: true, open: true }]])(
    'prints a card net whose cut line never crosses itself, %o',
    options => {
      const [net] = build({ faces, material: 'paper', ...options }).pieces;
      expect(crossings(net.cutLine)).toBe(0);
    },
  );

  it('marks the numbers on the net, one for each face', () => {
    const [net] = build({ faces, material: 'paper', numbers: true }).pieces;
    expect(
      net.faceMarks?.map(mark => Number(mark.text)).sort((a, b) => a - b),
    ).toEqual(numbering(solid.first, count));
    net.faceMarks?.forEach(mark => expect(mark.size).toBeGreaterThan(0));
  });
});

describe('polyhedron die', () => {
  it('makes a D20 unless told otherwise', () => {
    const result = buildPattern('polyhedron-die', {
      dims: { size: 150 },
      options: {},
      material: getMaterial('eva'),
      thicknessMm: 0,
      seamMm: 0,
    });
    if (!result.ok) throw new Error(result.message);
    expect(result.pattern.pieces[0].cut).toBe(20);
  });

  it('says when the foam is too thick for the faces', () => {
    const result = buildPattern('polyhedron-die', {
      dims: { size: 10 },
      options: {},
      choices: { faces: '12', measure: 'edge' },
      material: getMaterial('eva'),
      thicknessMm: 20,
      seamMm: 0,
    });
    expect(result.ok).toBe(false);
  });
});

describe('dieFrontView', () => {
  it.each(['10', '12', '20'] as const)(
    'stands the %s-faced die on the table, a long edge at true length',
    faces => {
      const view = dieFrontView(faces);
      const ys = view.edges.flat().map(([, y]) => y);
      expect(Math.min(...ys)).toBeCloseTo(0, 5);
      expect(Math.max(...ys)).toBeCloseTo(view.height, 5);
      const [[ax, ay], [bx, by]] = view.frontEdge;
      expect(Math.hypot(bx - ax, by - ay)).toBeCloseTo(1, 5);
      expect(view.width).toBeGreaterThan(view.height * 0.9);
    },
  );

  it.each(['12', '20'] as const)(
    'shows the %s-faced die’s edge along its top',
    faces => {
      const view = dieFrontView(faces);
      view.frontEdge.forEach(([, y]) => expect(y).toBeCloseTo(view.height, 5));
    },
  );

  it('shows the D10’s edge up its left side, as tall as across faces', () => {
    const view = dieFrontView('10');
    const [[ax, ay], [bx, by]] = view.frontEdge;
    expect(ax).toBeCloseTo(bx, 5);
    expect(ax).toBeCloseTo(-view.width / 2, 5);
    expect(Math.abs(by - ay)).toBeCloseTo(view.height, 5);
  });
});

describe('dieFrontView outline', () => {
  it.each(['10', '12', '20'] as const)(
    'runs round the %s-faced die, flat along the table and the top',
    faces => {
      const { outline, height, width } = dieFrontView(faces);
      const ys = outline.map(([, y]) => y);
      const xs = outline.map(([x]) => x);
      expect(Math.min(...ys)).toBeCloseTo(0, 5);
      expect(Math.max(...ys)).toBeCloseTo(height, 5);
      expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(width, 5);
      // Two corners on the table and two on the top: flat faces, seen edge on.
      expect(ys.filter(y => Math.abs(y) < 1e-5)).toHaveLength(2);
      expect(ys.filter(y => Math.abs(y - height) < 1e-5)).toHaveLength(2);
    },
  );
});
