import { readFile } from 'node:fs/promises';
import path from 'node:path';
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFRawStream,
  PDFString,
  StandardFonts,
  decodePDFRawStream,
} from 'pdf-lib';
import { inside } from '~/utils/assembly';
import { describe, expect, it } from 'vitest';
import { spotFinder } from '~/utils/labelSpot';
import { PAGE_MARGIN_MM, PAPERS, layoutPattern } from '~/utils/layout';
import { getMaterial } from '~/utils/materials';
import { buildPattern } from '~/utils/pattern';
import { INSTAGRAM_HANDLE, PROFILES } from '~/utils/seo';
import {
  FOOTER_GAP,
  entryHeight,
  fitLabel,
  flowList,
  labelPlan,
  besidePosition,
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

  it('prints bevel angles, degree sign and all', async () => {
    const result = buildPattern('bipyramid', {
      dims: { sides: 8, width: 100, depth: 75, height: 30, below: 30 },
      options: { double: false },
      material: getMaterial('eva'),
      thicknessMm: 4,
      seamMm: 0,
    });
    if (!result.ok) throw new Error(result.message);
    const layout = layoutPattern(result.pattern.pieces, PAPERS.a4);
    const doc = await PDFDocument.load(
      await patternPdf(layout, PAPERS.a4, { ...META, title: 'Bipyramid' }),
    );
    // The bevel guide can push the page map onto a second guide page.
    expect(doc.getPageCount()).toBeGreaterThan(layout.tiles.length);
  });

  it('runs a long list of steps on over another guide page', async () => {
    const layout = layoutFor(900);
    const pages = async (count: number) =>
      (
        await PDFDocument.load(
          await patternPdf(layout, PAPERS.a4, {
            ...META,
            assembly: Array.from(
              { length: count },
              (_, index) => `Join the pieces marked ${index + 1}.`,
            ),
          }),
        )
      ).getPageCount();
    expect(await pages(60)).toBeGreaterThan(await pages(2));
  });

  // What the guide page draws, as the hex its standard-font text is set in.
  const guideText = async (material: 'eva' | 'paper') => {
    const result = buildPattern('bipyramid', {
      dims: { sides: 8, width: 100, depth: 75, height: 30, below: 30 },
      options: { double: false },
      material: getMaterial(material),
      thicknessMm: 4,
      seamMm: 0,
    });
    if (!result.ok) throw new Error(result.message);
    const layout = layoutPattern(result.pattern.pieces, PAPERS.a4);
    const doc = await PDFDocument.load(
      await patternPdf(layout, PAPERS.a4, META),
    );
    const contents = doc.getPage(0).node.Contents();
    const streams =
      contents instanceof PDFArray
        ? contents.asArray().map(ref => doc.context.lookup(ref))
        : [contents];
    return streams
      .filter(stream => stream instanceof PDFRawStream)
      .map(stream =>
        new TextDecoder().decode(decodePDFRawStream(stream).decode()),
      )
      .join('')
      .toUpperCase();
  };
  const hex = (value: string) =>
    Buffer.from(value, 'latin1').toString('hex').toUpperCase();

  it('draws which way bevels slope when the pattern has any, and only then', async () => {
    const caption = hex('Back and front the same.');
    expect(await guideText('eva')).toContain(caption);
    expect(await guideText('paper')).not.toContain(caption);
  });

  it('prints the numbers marked on a net’s faces', async () => {
    const result = buildPattern('polyhedron-die', {
      dims: { size: 150 },
      options: { numbers: true },
      choices: { faces: '12', measure: 'across' },
      material: getMaterial('paper'),
      thicknessMm: 0,
      seamMm: 0,
    });
    if (!result.ok) throw new Error(result.message);
    const layout = layoutPattern(result.pattern.pieces, PAPERS.a4);
    const doc = await PDFDocument.load(
      await patternPdf(layout, PAPERS.a4, { ...META, title: 'Polyhedron die' }),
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

  it('drops the Instagram ask exactly when the page link would come within the gap', async () => {
    // The guide footer as printed, measured the way the export measures it.
    const fonts = await PDFDocument.create().then(async doc => ({
      regular: await doc.embedFont(StandardFonts.Helvetica),
      bold: await doc.embedFont(StandardFonts.HelveticaBold),
    }));
    const mm = (font: typeof fonts.regular, value: string) =>
      font.widthOfTextAtSize(value, 9) / (72 / 25.4);
    const left = PAGE_MARGIN_MM + 4;
    const right = PAPERS.a4.width - left;
    const askEnd =
      left +
      mm(fonts.regular, 'Generated with ') +
      mm(fonts.bold, 'CosplayShapes') +
      mm(fonts.regular, '  ·  Tag ') +
      mm(fonts.bold, INSTAGRAM_HANDLE) +
      mm(fonts.regular, ' on Instagram');
    const linkFor = (length: number) =>
      `cosplayshapes.com/patterns/${'m'.repeat(length)}`;
    const room = (length: number) =>
      right - mm(fonts.regular, linkFor(length)) - askEnd;
    // The first link long enough to leave less than the gap.
    const tooLong = Array.from({ length: 60 }, (_, n) => n).find(
      n => room(n) < FOOTER_GAP,
    );
    if (tooLong === undefined || tooLong === 0)
      throw new Error('No link length crosses the gap on A4');

    const guideLinks = async (length: number) => {
      const bytes = await patternPdf(layoutFor(900), PAPERS.a4, {
        ...META,
        link: `https://${linkFor(length)}`,
      });
      return linkTargets(await PDFDocument.load(bytes))[0];
    };
    expect(await guideLinks(tooLong - 1)).toEqual([
      SHARE,
      PROFILES.instagram,
      SHARE,
    ]);
    expect(await guideLinks(tooLong)).toEqual([SHARE, SHARE]);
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

describe('besidePosition', () => {
  const area = { x: 12, y: 12, width: 186, height: 273 };
  const narrow = { minX: 40, minY: 12, width: 9, height: 150 };

  it('sets the label just right of a piece too narrow to hold it', () => {
    expect(besidePosition({ box: narrow, width: 30, area })).toMatchObject({
      x: 52,
      y: 87,
    });
  });

  it('keeps clear of a label already set there', () => {
    const first = besidePosition({ box: narrow, width: 30, area });
    const second = besidePosition({
      box: narrow,
      width: 30,
      area,
      obstacles: [first.box],
    });
    expect(second.x).not.toBe(first.x);
    expect(
      second.box.minX >= first.box.minX + first.box.width ||
        second.box.minX + second.box.width <= first.box.minX ||
        second.box.minY >= first.box.minY + first.box.height ||
        second.box.minY + second.box.height <= first.box.minY,
    ).toBe(true);
  });

  it('never pulls a label back onto its own piece at the page edge', () => {
    const atEdge = { minX: 12, minY: 40, width: 9, height: 150 };
    const right = { minX: 24, minY: 0, width: 160, height: 300 };
    const position = besidePosition({
      box: atEdge,
      width: 30,
      area,
      obstacles: [right],
    });
    expect(position.box.minX).toBeGreaterThanOrEqual(12);
    const onPiece =
      position.box.minX < atEdge.minX + atEdge.width &&
      position.box.minY < atEdge.minY + atEdge.height &&
      position.box.minY + position.box.height > atEdge.minY;
    expect(onPiece).toBe(false);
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

  it('gives a piece too small to show on any page no label', async () => {
    const result = buildPattern('bipyramid', {
      dims: { sides: 16, width: 4, depth: 4, height: 1, below: 1 },
      options: { double: true },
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
    expect(plan.every(({ parts }) => parts.length === 0)).toBe(true);
  });
});
