import { describe, expect, it } from 'vitest';
import { getMaterial, type MaterialId } from '~/utils/materials';
import { buildPattern, type PatternEdge, type Piece } from '.';
import { dieEdge, dieFrontView, type DieFaces } from './polyhedronDie';

const build = ({
  faces = '12',
  size = 150,
  measure = 'across',
  half = false,
  open = false,
  numbers = false,
  material = 'eva',
  thicknessMm = 0,
}: {
  faces?: DieFaces;
  size?: number;
  measure?: 'across' | 'edge';
  half?: boolean;
  open?: boolean;
  numbers?: boolean;
  material?: MaterialId;
  thicknessMm?: number;
} = {}) => {
  const result = buildPattern('polyhedron-die', {
    dims: { size },
    options: { half, open, numbers },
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

const factOf = (pattern: ReturnType<typeof build>, label: string) =>
  pattern.facts.find(fact => fact.label === label)?.lengths ?? [];

const upTo = (count: number) =>
  Array.from({ length: count }, (_, index) => index + 1);

/**
 * Per count: the faces' corners, the edges, the bevel (half of 180° less
 * the angle between faces), across faces for an edge 1 long, and the
 * corners round a flat back's base.
 */
const SOLIDS = [
  {
    faces: '12',
    corners: 5,
    edges: 30,
    bevel: 31.717,
    across: 2.227033,
    base: 10,
  },
  {
    faces: '20',
    corners: 3,
    edges: 30,
    bevel: 20.905,
    across: 1.511523,
    base: 12,
  },
] as const;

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

  it('cuts one matching face for foam, every edge bevelled alike', () => {
    const { pieces, facts } = build({ faces });
    expect(pieces).toHaveLength(1);
    const [face] = pieces;
    expect(face.cut).toBe(count);
    expect(face.outline).toHaveLength(solid.corners);
    face.edges.forEach(side => {
      expect(lengthOf(side)).toBeCloseTo(dieEdge(faces, 150, 'across'), 6);
      expect(side.bevel).toBeCloseTo(solid.bevel, 2);
    });
    expect(facts).toContainEqual({
      label: 'Largest bevel',
      degrees: expect.closeTo(solid.bevel, 2),
    });
  });

  it('numbers every face, opposite faces adding up to one more than the count', () => {
    const { pieces, model } = build({ faces, numbers: true });
    expect(pieces).toHaveLength(count);
    expect(
      marks(pieces)
        .map(Number)
        .sort((a, b) => a - b),
    ).toEqual(upTo(count));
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
      expect(number + numbers[opposite]).toBe(count + 1);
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
    expect(marks(pieces)).not.toContain(String(count));
    const counts = joinCounts(pieces);
    expect(counts.size).toBe(solid.edges - solid.corners);
    counts.forEach(edges => expect(edges).toHaveLength(2));
    if (model.kind !== 'solid') throw new Error('Expected a solid model');
    expect(model.faces).toHaveLength(count - 1);
  });

  it('cuts through the middle onto a flat base, numbering the faces looking up', () => {
    const pattern = build({ faces, half: true, numbers: true });
    const base = pattern.pieces.filter(piece => piece.name === 'Base');
    expect(base).toHaveLength(1);
    expect(base[0].outline).toHaveLength(solid.base);
    expect(
      marks(pattern.pieces)
        .map(Number)
        .sort((a, b) => a - b),
    ).toEqual(upTo(count / 2));
    expect(factOf(pattern, 'Outside size')[2]).toBeCloseTo(75, 6);
  });

  it('lifts a flat back by the foam it sits on', () => {
    const pattern = build({ faces, half: true, thicknessMm: 6 });
    expect(factOf(pattern, 'Outside size')[2]).toBeCloseTo(81, 6);
    const base = pattern.pieces.find(piece => piece.name === 'Base');
    base?.edges.forEach(edge => expect(edge.bevel).toBe(0));
  });

  it('leaves the base out of an open flat back, its rim free', () => {
    const { pieces } = build({ faces, half: true, open: true });
    expect(pieces.some(piece => piece.name === 'Base')).toBe(false);
    const rims = pieces.reduce(
      (sum, piece) =>
        sum +
        piece.cut * piece.edges.filter(edge => edge.join === undefined).length,
      0,
    );
    expect(rims).toBe(solid.base);
  });

  it.each([
    [{}],
    [{ numbers: true }],
    [{ open: true }],
    [{ half: true }],
    [{ half: true, open: true, numbers: true }],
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

  it('marks the numbers on the net, one for each face', () => {
    const [net] = build({ faces, material: 'paper', numbers: true }).pieces;
    expect(
      net.faceMarks?.map(mark => Number(mark.text)).sort((a, b) => a - b),
    ).toEqual(upTo(count));
    net.faceMarks?.forEach(mark => expect(mark.size).toBeGreaterThan(0));
  });
});

describe('polyhedron die', () => {
  it('bevels the D12 half’s rim to stand flat where the faces lean out', () => {
    const { pieces } = build({ half: true, open: true });
    const rimBevels = (sides: number) =>
      pieces
        .filter(piece => piece.outline.length === sides)
        .flatMap(piece => piece.edges)
        .filter(edge => edge.join === undefined)
        .map(edge => edge.bevel);
    // The side faces lean out; the small faces lean in and are cut square,
    // as on any seat.
    expect(rimBevels(6)).toEqual([expect.closeTo(26.565, 2)]);
    expect(rimBevels(3)).toEqual([0]);
  });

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
  it.each(['12', '20'] as const)(
    'stands the %s-faced die on the table, its front edge at true length',
    faces => {
      const view = dieFrontView(faces);
      const ys = view.edges.flat().map(([, y]) => y);
      expect(Math.min(...ys)).toBeCloseTo(0, 5);
      expect(Math.max(...ys)).toBeCloseTo(view.height, 5);
      const [[ax, ay], [bx, by]] = view.frontEdge;
      expect(ay).toBeCloseTo(view.height, 5);
      expect(by).toBeCloseTo(view.height, 5);
      expect(bx - ax).toBeCloseTo(1, 5);
      expect(view.width).toBeGreaterThan(view.height * 0.9);
    },
  );
});

describe('dieFrontView outline', () => {
  it.each(['12', '20'] as const)(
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
