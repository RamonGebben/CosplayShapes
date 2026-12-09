import { assemblySteps } from '~/utils/assembly';
import { downloadBlob, patternFileName } from '~/utils/download';
import type { Layout, Paper } from '~/utils/layout';
import type { Pattern } from '~/utils/pattern';
import { SITE } from '~/utils/seo';
import type { ShapeSlug } from '~/utils/shapes';
import type { Unit } from '~/utils/units';

export interface PdfDownload {
  slug: ShapeSlug;
  layout: Layout;
  paper: Paper;
  pattern: Pattern;
  /** The pattern's name, e.g. "Cone" or "Bracer". */
  name: string;
  materialLabel: string;
  unit: Unit;
  /** The page the pattern belongs to, printed as the PDF's home link. */
  pagePath: string;
  /** The link that opens this exact pattern, for the QR code. */
  share: string;
}

/**
 * Makes the tiled PDF and hands it to the browser. The PDF code loads only
 * now, so pages that never print don't carry it. Throws if it can't be made.
 */
export const downloadPatternPdf = async ({
  slug,
  layout,
  paper,
  pattern,
  name,
  materialLabel,
  unit,
  pagePath,
  share,
}: PdfDownload) => {
  const [{ patternPdf }, headingFont] = await Promise.all([
    import('~/utils/pdfExport'),
    // Without the display face the headings fall back to Helvetica Bold.
    fetch('/fonts/BigShoulders-Black.ttf')
      .then(response => (response.ok ? response.arrayBuffer() : undefined))
      .catch(() => undefined),
  ]);
  const bytes = await patternPdf(
    layout,
    paper,
    {
      title: `${name} pattern`,
      materialLabel,
      unit,
      link: `${SITE.url}${pagePath}`,
      share,
      notes: pattern.notes,
      assembly: assemblySteps(pattern.pieces),
    },
    headingFont,
  );
  downloadBlob(
    new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
    patternFileName(slug, 'pdf', paper.id),
  );
};
