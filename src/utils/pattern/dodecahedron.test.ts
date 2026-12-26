import { describe, expect, it } from 'vitest';
import { getMaterial, type MaterialId } from '~/utils/materials';
import { buildPattern, type PatternEdge, type Piece } from '.';
import { dodecahedronEdge } from './dodecahedron';

const build = ({
  size = 150,
  measure = 'across',
  half = false,
  open = false,
  numbers = false,
  material = 'eva',
  thicknessMm = 0,
}: {
  size?: number;
  measure?: 'across' | 'edge';
  half?: boolean;
  open?: boolean;
  numbers?: boolean;
  material?: MaterialId;
  thicknessMm?: number;
} = {}) => {
  const result = buildPattern('dodecahedron', {
    dims: { size },
    options: { half, open, numbers },
    choices: { measure },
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

describe('dodecahedron', () => {
  it('measures across faces or along an edge', () => {
    // Across faces is the edge times 2.2270, twice the inradius.
    expect(dodecahedronEdge(150, 'across')).toBeCloseTo(150 / 2.227033, 4);
    expect(dodecahedronEdge(60, 'edge')).toBe(60);
    const [width, depth, height] = factOf(build(), 'Outside size');
    expect(height).toBeCloseTo(150, 6);
    expect(Math.max(width, depth)).toBeGreaterThan(150);
  });

  it('cuts twelve matching pentagons for foam, every edge bevelled alike', () => {
    const { pieces, facts } = build();
    expect(pieces).toHaveLength(1);
    const [face] = pieces;
    expect(face.cut).toBe(12);
    expect(face.outline).toHaveLength(5);
    const edge = dodecahedronEdge(150, 'across');
    face.edges.forEach(side => {
      expect(lengthOf(side)).toBeCloseTo(edge, 6);
      // Half of 180° less the 116.57° between faces.
      expect(side.bevel).toBeCloseTo(31.717, 2);
    });
    expect(facts).toContainEqual({
      label: 'Largest bevel',
      degrees: expect.closeTo(31.717, 2),
    });
  });

  it('numbers every face for a die, opposite faces adding up to 13', () => {
    const { pieces, model } = build({ numbers: true });
    expect(pieces).toHaveLength(12);
    expect(
      marks(pieces)
        .map(Number)
        .sort((a, b) => a - b),
    ).toEqual(Array.from({ length: 12 }, (_, index) => index + 1));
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
      expect(number + numbers[opposite]).toBe(13);
    });
  });

  it('glues every edge to exactly one other on numbered faces', () => {
    const counts = joinCounts(build({ numbers: true }).pieces);
    counts.forEach(edges => expect(edges).toHaveLength(2));
    expect(counts.size).toBe(30);
  });

  it('leaves the bottom face out, its edges free, when open', () => {
    const { pieces, model } = build({ open: true, numbers: true });
    expect(cutCount(pieces)).toBe(11);
    expect(marks(pieces)).not.toContain('12');
    const counts = joinCounts(pieces);
    expect(counts.size).toBe(25);
    counts.forEach(edges => expect(edges).toHaveLength(2));
    if (model.kind !== 'solid') throw new Error('Expected a solid model');
    expect(model.faces).toHaveLength(11);
  });

  it('cuts through the middle onto a ten-sided base for a flat back', () => {
    const pattern = build({ half: true, numbers: true });
    const sides = pattern.pieces.map(piece => piece.outline.length);
    expect(sides.filter(count => count === 10)).toHaveLength(1);
    expect(sides.filter(count => count === 5)).toHaveLength(1);
    expect(sides.filter(count => count === 6)).toHaveLength(5);
    // The small faces are all the same, so share one piece cut 5 times.
    const small = pattern.pieces.find(piece => piece.outline.length === 3);
    expect(small?.cut).toBe(5);
    expect(marks(pattern.pieces).sort()).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
    ]);
    expect(factOf(pattern, 'Outside size')[2]).toBeCloseTo(75, 6);
  });

  it('lifts a flat back by the foam it sits on', () => {
    const pattern = build({ half: true, thicknessMm: 6 });
    expect(factOf(pattern, 'Outside size')[2]).toBeCloseTo(81, 6);
    const base = pattern.pieces.find(piece => piece.outline.length === 10);
    base?.edges.forEach(edge => expect(edge.bevel).toBe(0));
  });

  it('leaves the base out of an open flat back, its rim bevelled to sit flat', () => {
    const { pieces } = build({ half: true, open: true });
    expect(pieces.some(piece => piece.outline.length === 10)).toBe(false);
    const rims = pieces.reduce(
      (sum, piece) =>
        sum +
        piece.cut * piece.edges.filter(edge => edge.join === undefined).length,
      0,
    );
    expect(rims).toBe(10);
    // The side faces lean out, so they're bevelled to stand flat; the small
    // faces lean in and are cut square, as on any seat.
    const rimBevels = (sides: number) =>
      pieces
        .filter(piece => piece.outline.length === sides)
        .flatMap(piece => piece.edges)
        .filter(edge => edge.join === undefined)
        .map(edge => edge.bevel);
    expect(rimBevels(6)).toEqual([expect.closeTo(26.565, 2)]);
    expect(rimBevels(3)).toEqual([0]);
  });

  it.each([
    [{}],
    [{ numbers: true }],
    [{ open: true }],
    [{ half: true }],
    [{ half: true, open: true, numbers: true }],
  ])('folds up from one net for card, %o', options => {
    const { pieces } = build({ material: 'paper', ...options });
    expect(pieces).toHaveLength(1);
    const [net] = pieces;
    expect(net.name).toBe('Net');
    const counts = joinCounts(pieces);
    counts.forEach(edges => expect(edges).toHaveLength(2));
    // One tab for each pair of edges glued together.
    expect((net.cutLine.length - net.outline.length) / 2).toBe(counts.size);
  });

  it('marks the numbers on the net, one for each face', () => {
    const [net] = build({ material: 'paper', numbers: true }).pieces;
    expect(net.faceMarks).toHaveLength(12);
    net.faceMarks?.forEach(mark => expect(mark.size).toBeGreaterThan(0));
  });

  it('says when the foam is too thick for the faces', () => {
    const result = buildPattern('dodecahedron', {
      dims: { size: 10 },
      options: {},
      choices: { measure: 'edge' },
      material: getMaterial('eva'),
      thicknessMm: 20,
      seamMm: 0,
    });
    expect(result.ok).toBe(false);
  });
});
