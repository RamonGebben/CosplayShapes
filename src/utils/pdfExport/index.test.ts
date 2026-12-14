import { readFile } from 'node:fs/promises';
import path from 'node:path';
import {
  PDFDict,
  PDFDocument,
  PDFName,
  PDFString,
  StandardFonts,
} from 'pdf-lib';
import { inside } from '~/utils/assembly';
import { describe, expect, it } from 'vitest';
import { spotFinder } from '~/utils/labelSpot';
import { PAPERS, layoutPattern } from '~/utils/layout';
import { getMaterial } from '~/utils/materials';
import { buildPattern } from '~/utils/pattern';
import { PROFILES } from '~/utils/seo';
import {
  entryHeight,
  fitLabel,
  flowList,
  labelPlan,
  labelPosition,
  pageRanges,
  patternPdf,
  type PdfMeta,
} from '.';

const layoutFor = (circumference: number) => {
  const result = buildPattern('cylinder', {
    dims: { circumference, height: 100 },
    options: {},
    material: getMaterial('eva'),
    thicknessMm: 0,
    seamMm: 0,
  });
  if (!result.ok) throw new Error(result.message);
  return layoutPattern(result.pattern.pieces, PAPERS.a4);
};

const SHARE =
  'https://cosplayshapes.com/cylinder?v=1&unit=cm&circumference=90.0&height=10.0';

const META: PdfMeta = {
  title: 'Cylinder',
  materialLabel: 'EVA 6 mm',
  unit: 'cm',
  link: 'https://cosplayshapes.com/cylinder',
  share: SHARE,
};

/** Every link annotation's target, page by page. */
const linkTargets = (doc: PDFDocument) =>
  doc.getPages().map(page =>
    page.node
      .Annots()
      ?.asArray()
      .map(ref => doc.context.lookup(ref, PDFDict))
      .map(annot => annot.lookup(PDFName.of('A'), PDFDict))
      .map(action => action.lookup(PDFName.of('URI'), PDFString).decodeText()),
  );

describe('patternPdf', () => {
  it('prints a piece with a hole, such as a hat dome ring', async () => {
    const result = buildPattern('hat-dome', {
      dims: {
        circumference: 1260,
        height: 140,
        gores: 8,
        head: 570,
        ease: 20,
        ringParts: 1,
        curlDepth: 40,
        bandDepth: 40,
      },
      options: { curl: true, band: true },
      material: getMaterial('fabric'),
      thicknessMm: 0,
      seamMm: 10,
    });
    if (!result.ok) throw new Error(result.message);
    const layout = layoutPattern(result.pattern.pieces, PAPERS.a4);
    const doc = await PDFDocument.load(
      await patternPdf(layout, PAPERS.a4, { ...META, title: 'Hat dome' }),
    );
    expect(doc.getPageCount()).toBe(layout.tiles.length + 1);
  });

  it('writes a guide page plus one page per tile, at the paper’s true size', async () => {
    const layout = layoutFor(900);
    const bytes = await patternPdf(layout, PAPERS.a4, META);
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(layout.tiles.length + 1);
    const { width, height } = doc.getPage(0).getSize();
    expect(width).toBeCloseTo((210 * 72) / 25.4, 2);
    expect(height).toBeCloseTo((297 * 72) / 25.4, 2);
  });

  it('links every page to the exact pattern, QR code included', async () => {
    const bytes = await patternPdf(layoutFor(900), PAPERS.a4, META);
    const [guide, ...tiles] = linkTargets(await PDFDocument.load(bytes));
    // The QR code, the Instagram handle and the footer link.
    expect(guide).toEqual([SHARE, PROFILES.instagram, SHARE]);
    tiles.forEach(targets => expect(targets).toEqual([SHARE]));
  });

  it('leaves out the Instagram ask when the page link leaves no room', async () => {
    const link = `https://cosplayshapes.com/${'long-'.repeat(20)}`;
    const bytes = await patternPdf(layoutFor(900), PAPERS.a4, {
      ...META,
      link,
    });
    const [guide] = linkTargets(await PDFDocument.load(bytes));
    expect(guide).toEqual([SHARE, SHARE]);
  });

  it('embeds Big Shoulders for the headings when its bytes are passed', async () => {
    const font = await readFile(
      path.join(process.cwd(), 'public/fonts/BigShoulders-Black.ttf'),
    );
    const bytes = await patternPdf(layoutFor(300), PAPERS.a4, META, font);
    const doc = await PDFDocument.load(bytes);
    const fontNames = doc.context
      .enumerateIndirectObjects()
      .map(([, object]) => object)
      .filter(object => object instanceof PDFDict)
      .map(dict => dict.get(PDFName.of('BaseFont'))?.toString() ?? '');
    expect(fontNames.some(name => name.includes('BigShoulders'))).toBe(true);
  });
});

describe('labelPosition', () => {
  const area = { x: 12, y: 12, width: 186, height: 273 };

  it('keeps the title on the piece’s label point when it fits', () => {
    expect(
      labelPosition({
        box: { minX: 40, minY: 40, width: 100, height: 60 },
        anchor: [90, 70],
        placement: 'across',
        width: 30,
        area,
      }),
    ).toEqual({ x: 90, y: 70 });
  });

  it('sets the label just right of a piece too narrow to hold it', () => {
    const position = labelPosition({
      box: { minX: 12, minY: 12, width: 9, height: 150 },
      anchor: [16.5, 87],
      placement: 'beside',
      width: 30,
      area,
    });
    expect(position).toEqual({ x: 24, y: 87 });
  });

  it('pulls a label inside the page by its real width, not a fixed margin', () => {
    const position = labelPosition({
      box: { minX: -400, minY: 40, width: 600, height: 60 },
      anchor: [-100, 70],
      placement: 'across',
      width: 20,
      area,
    });
    expect(position.x).toBe(12 + 10 + 1);
  });
});

describe('fitLabel', () => {
  const square = (side: number) =>
    [
      [0, 0],
      [side, 0],
      [side, side],
      [0, side],
    ] as const;

  it('sets the label across a piece with room for it, in the middle', () => {
    const spot = fitLabel(spotFinder([...square(100)]), 30);
    expect(spot?.placement).toBe('across');
    expect(spot?.x).toBeCloseTo(50, 0);
  });

  it('turns the label along a strip too narrow to hold it across', () => {
    const strip = [
      [0, 0],
      [16, 0],
      [16, 200],
      [0, 200],
    ] as const;
    expect(fitLabel(spotFinder([...strip]), 40)?.placement).toBe('along');
  });

  it('gives up on a piece too small for the label either way', () => {
    expect(fitLabel(spotFinder([...square(8)]), 40)).toBeUndefined();
  });
});

describe('pageRanges', () => {
  const tile = (column: number, row: number) => ({
    column,
    row,
    name: `${'AB'[column]}${row + 1}`,
  });

  it('runs three or more pages down a column together', () => {
    expect(
      pageRanges([tile(0, 0), tile(1, 0), tile(0, 1), tile(0, 2), tile(1, 1)]),
    ).toBe('A1\u2013A3, B1, B2');
  });
});

describe('flowList', () => {
  const one = entryHeight(1);

  it('spreads entries evenly down and across the columns', () => {
    expect(flowList(Array(6).fill(one), 2, 200)).toEqual([
      { column: 0, top: 0 },
      { column: 0, top: one },
      { column: 0, top: one * 2 },
      { column: 1, top: 0 },
      { column: 1, top: one },
      { column: 1, top: one * 2 },
    ]);
  });

  it('never squeezes entries closer than their height', () => {
    const spots = flowList(Array(20).fill(one), 2, one * 4);
    expect(spots).toHaveLength(8);
    expect(spots.every(({ top }) => top % one === 0)).toBe(true);
  });

  it('starts a new column when a tall entry would run past the foot', () => {
    const spots = flowList([one, entryHeight(4)], 2, one * 2);
    expect(spots[1]).toEqual({ column: 1, top: 0 });
  });
});

describe('labelPlan', () => {
  it('leaves out a page that shows only a piece’s opening', async () => {
    // A ring whose head opening is bigger than a whole A4 page.
    const result = buildPattern('hat-dome', {
      dims: {
        circumference: 4000,
        height: 300,
        gores: 12,
        head: 1800,
        ease: 20,
        ringParts: 1,
        curlDepth: 40,
        bandDepth: 40,
      },
      options: { curl: false, band: false },
      material: getMaterial('eva'),
      thicknessMm: 0,
      seamMm: 0,
    });
    if (!result.ok) throw new Error(result.message);
    const layout = layoutPattern(result.pattern.pieces, PAPERS.a4);
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const plan = labelPlan(
      layout,
      { regular: font, bold: font, heading: font },
      'EVA',
    );
    const ring = plan.find(({ placed }) => placed.piece.name === 'Base ring');
    if (!ring) throw new Error('no ring');
    const { piece, x, y } = ring.placed;
    const [hole] = piece.holes;
    const inOpening = layout.tiles.filter(({ column, row }) => {
      const left = column * layout.tileWidth - x;
      const top = row * layout.tileHeight - y;
      const corners = [
        [left, top],
        [left + layout.tileWidth, top],
        [left, top + layout.tileHeight],
        [left + layout.tileWidth, top + layout.tileHeight],
      ] as const;
      return corners.every(corner => inside(corner, hole.cutLine));
    });
    expect(inOpening.length).toBeGreaterThan(0);
    const listed = ring.parts.map(({ tile }) => tile);
    inOpening.forEach(tile => expect(listed).not.toContainEqual(tile));
  });
});
