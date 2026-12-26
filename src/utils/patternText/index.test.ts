import { describe, expect, it } from 'vitest';
import { generatorReducer, initialState } from '~/utils/generatorState';
import { PAPERS, layoutPattern } from '~/utils/layout';
import { getMaterial } from '~/utils/materials';
import { buildPattern, type Piece, type Polyline } from '~/utils/pattern';
import {
  besideSpot,
  exportSummary,
  formatFact,
  labelPlacement,
  materialLabel,
  patternSummary,
  screenLabelSpot,
  clearOfFaceMark,
  screenLabels,
} from '.';

describe('exportSummary', () => {
  it('counts pieces and printed pages', () => {
    const result = buildPattern('cylinder', {
      dims: { circumference: 900, height: 100 },
      options: { ends: true },
      material: getMaterial('eva'),
      thicknessMm: 0,
      seamMm: 0,
    });
    if (!result.ok) throw new Error(result.message);
    const layout = layoutPattern(result.pattern.pieces, PAPERS.letter);
    const summary = exportSummary(layout, PAPERS.letter);
    expect(summary.pieces).toBe('2 pieces');
    expect(summary.pages).toMatch(/^\d+ Letter pages?$/);
  });
});

describe('materialLabel', () => {
  it('adds the thickness only when there is one', () => {
    expect(materialLabel(getMaterial('eva'), 6)).toBe('EVA 6 mm');
    expect(materialLabel(getMaterial('fabric'), 0)).toBe('Fabric');
  });
});

describe('formatFact', () => {
  it('formats lengths in the unit and angles in degrees', () => {
    expect(formatFact({ label: 'Face', lengths: [100, 254] }, 'in')).toBe(
      '3.94\u00a0in\u00a0×\u00a010.00\u00a0in',
    );
    expect(formatFact({ label: 'Arc', degrees: 19.08 }, 'cm')).toBe('19.1°');
  });
});

const rectPiece = (
  width: number,
  height: number,
  holes: Array<Polyline> = [],
) =>
  ({
    outline: [
      [0, 0],
      [width, 0],
      [width, height],
      [0, height],
    ],
    holes: holes.map(hole => ({ outline: hole, cutLine: hole })),
  }) as unknown as Piece;

describe('labelPlacement', () => {
  it('sets the label across a piece wide enough for it', () => {
    expect(labelPlacement({ width: 200, height: 100 }, 16, 5)).toBe('across');
  });

  it('turns the label along a tall narrow piece', () => {
    expect(labelPlacement({ width: 30, height: 200 }, 16, 5)).toBe('along');
  });

  it('sets the label beside a piece too small either way', () => {
    expect(labelPlacement({ width: 10, height: 20 }, 16, 5)).toBe('beside');
  });
});

describe('screenLabelSpot', () => {
  it('sets the label across a piece wide enough for it', () => {
    expect(screenLabelSpot(rectPiece(200, 100), 16, 5)?.placement).toBe(
      'across',
    );
  });

  it('turns the label along a tall narrow piece', () => {
    expect(screenLabelSpot(rectPiece(30, 200), 16, 5)?.placement).toBe('along');
  });

  it('leaves a label that fits neither way for beside the piece', () => {
    expect(screenLabelSpot(rectPiece(10, 20), 16, 5)).toBeUndefined();
  });

  it('keeps the label off a hole in the middle of the piece', () => {
    const hole: Polyline = [
      [40, 30],
      [160, 30],
      [160, 170],
      [40, 170],
    ];
    const spot = screenLabelSpot(rectPiece(200, 200, [hole]), 16, 5);
    expect(spot).toBeDefined();
    const { x, y } = spot ?? { x: 100, y: 100 };
    expect(x > 40 && x < 160 && y > 30 && y < 170).toBe(false);
  });
});

describe('besideSpot', () => {
  const piece = { minX: 0, minY: 0, width: 10, height: 20 };

  it('sets the label to the right of a piece with room there', () => {
    expect(besideSpot(piece, 16, 5, [])).toMatchObject({
      x: 15,
      y: 10,
      anchor: 'start',
    });
  });

  it('moves the label left when another piece sits to the right', () => {
    const neighbour = { minX: 20, minY: 0, width: 30, height: 30 };
    expect(besideSpot(piece, 16, 5, [neighbour]).anchor).toBe('end');
  });

  it('drops the label below a piece hemmed in on both sides', () => {
    const left = { minX: -40, minY: 0, width: 30, height: 30 };
    const right = { minX: 20, minY: 0, width: 30, height: 30 };
    expect(besideSpot(piece, 16, 5, [left, right])).toMatchObject({
      x: 5,
      anchor: 'middle',
    });
  });
});

describe('screenLabels', () => {
  /** A rectangle piece with everything a layout reads from it. */
  const laidPiece = (width: number, height: number) => {
    const piece = rectPiece(width, height);
    return {
      ...piece,
      cutLine: piece.outline,
      label: [width / 2, height / 2] as const,
    } as Piece;
  };
  const overlap = (
    a: { minX: number; minY: number; width: number; height: number },
    b: { minX: number; minY: number; width: number; height: number },
  ) =>
    a.minX < b.minX + b.width &&
    b.minX < a.minX + a.width &&
    a.minY < b.minY + b.height &&
    b.minY < a.minY + a.height;

  it('keeps the labels of small neighbours from landing on each other', () => {
    // Three slivers in a row, each too small for its label.
    const placed = [0, 1, 2].map(index => ({
      piece: laidPiece(6, 40),
      x: index * 20,
      y: 0,
      longest: 16,
    }));
    const labels = screenLabels(placed, 5);
    expect(labels.every(label => label.placement === 'beside')).toBe(true);
    const boxes = labels.map((label, index) => {
      const width = 16 * 5 * 0.56;
      const left =
        label.anchor === 'start'
          ? label.x
          : label.anchor === 'end'
            ? label.x - width
            : label.x - width / 2;
      return {
        minX: left + placed[index].x,
        minY: label.y - 5 * 0.9,
        width,
        height: 5 * 2.6,
      };
    });
    boxes.forEach((box, index) =>
      boxes
        .slice(index + 1)
        .forEach(other => expect(overlap(box, other)).toBe(false)),
    );
  });

  it('keeps a label beside the last piece on screen', () => {
    // A sliver hard against the right of the view, with room to its left.
    const [label] = screenLabels(
      [{ piece: laidPiece(6, 40), x: 94, y: 30, longest: 16 }],
      5,
      { minX: 0, minY: 0, width: 100, height: 100 },
    );
    const width = 16 * 5 * 0.56;
    const right =
      label.anchor === 'end'
        ? label.x
        : label.anchor === 'middle'
          ? label.x + width / 2
          : label.x + width;
    expect(94 + right).toBeLessThanOrEqual(100);
  });

  it('leaves a label that fits on its piece', () => {
    const [label] = screenLabels(
      [{ piece: laidPiece(200, 100), x: 0, y: 0, longest: 16 }],
      5,
    );
    expect(label).toMatchObject({ placement: 'across', anchor: 'middle' });
  });
});

describe('patternSummary', () => {
  it('names the shape, its sizes in the maker’s unit and the material', () => {
    expect(patternSummary(initialState('cone'))).toBe(
      'Cone · 22 × 15 cm · EVA 6 mm',
    );
  });

  it('follows the unit', () => {
    expect(patternSummary(initialState('cylinder', { unit: 'in' }))).toBe(
      'Cylinder · 11.02 × 2.36 in · EVA 6 mm',
    );
  });

  it('leaves out a size that doesn’t read', () => {
    const state = generatorReducer(initialState('cone'), {
      type: 'dim',
      key: 'height',
      value: 'abc',
    });
    expect(patternSummary(state)).toBe('Cone · 22 cm · EVA 6 mm');
  });

  it('takes a page’s own name', () => {
    expect(patternSummary(initialState('cone'), 'Horn')).toMatch(/^Horn · /);
  });
});

describe('clearOfFaceMark', () => {
  const piece = (faceMarks: Piece['faceMarks']): Piece => ({
    id: 'A',
    name: 'Net',
    cut: 1,
    outline: [],
    cutLine: [],
    holes: [],
    stitch: false,
    edges: [],
    folds: [],
    notches: [],
    label: [50, 50],
    faceMarks,
  });

  it('moves a label sitting on a face mark down below it', () => {
    const [x, y] = clearOfFaceMark(
      piece([{ text: '1', at: [50, 50], size: 20 }]),
      [50, 50],
      4,
    );
    expect(x).toBe(50);
    expect(y).toBeCloseTo(50 + 8 + 4, 6);
  });

  it('leaves a label clear of every mark where it is', () => {
    expect(
      clearOfFaceMark(
        piece([{ text: '2', at: [100, 100], size: 20 }]),
        [50, 50],
        4,
      ),
    ).toEqual([50, 50]);
    expect(clearOfFaceMark(piece(undefined), [50, 50], 4)).toEqual([50, 50]);
  });
});
