import { ImageResponse } from 'next/og';
import { ShapeIcon } from '~/atoms/ShapeIcon';
import type { Layout } from '~/utils/layout';
import type { ShapeSlug } from '~/utils/shapes';
import { toPath } from '~/utils/svgExport';
import { INK, ULTRAMARINE, YELLOW, fontData } from './card';

export const PREVIEW_SIZE = { width: 800, height: 500 };

const FIELD_WIDTH = 240;
const STRIP_HEIGHT = 64;
const INSET = 24;

/**
 * The flat pattern as a picture: cut lines in ink on white, guides dashed in
 * ultramarine, with strokes sized to the drawing so they read once scaled.
 */
const patternImage = (layout: Layout) => {
  const longest = Math.max(layout.width, layout.height);
  const margin = longest * 0.03;
  const stroke = longest / 220;
  const paths = layout.placed.flatMap(({ piece, x, y }) => [
    `<path d="${toPath(piece.cutLine, true, x, y)}" fill="#fff" stroke="${INK}" stroke-width="${stroke}" stroke-linejoin="round"/>`,
    ...[
      ...(piece.stitch ? [toPath(piece.outline, true, x, y)] : []),
      ...piece.folds.map(fold => toPath(fold, false, x, y)),
    ].map(
      d =>
        `<path d="${d}" fill="none" stroke="${ULTRAMARINE}" stroke-width="${stroke * 0.8}" stroke-dasharray="${stroke * 4} ${stroke * 3}"/>`,
    ),
  ]);
  const width = layout.width + margin * 2;
  const height = layout.height + margin * 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-margin} ${-margin} ${width} ${height}">${paths.join('')}</svg>`;
  const box = {
    width: PREVIEW_SIZE.width - FIELD_WIDTH - INSET * 2,
    height: PREVIEW_SIZE.height - STRIP_HEIGHT - INSET * 2,
  };
  const scale = Math.min(box.width / width, box.height / height);
  return {
    src: `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`,
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  };
};

/**
 * A still of one embed's settings: the shape on the ultramarine field, its
 * flat pattern on paper, and the summary under both. Without a layout (the
 * settings didn't build) the paper says so instead.
 */
export const renderPreview = async ({
  slug,
  summary,
  layout,
  headers,
}: {
  slug: ShapeSlug;
  /** The pattern's one-line summary, which starts with its name. */
  summary: string;
  layout?: Layout;
  headers: Record<string, string>;
}) => {
  const image = layout && patternImage(layout);
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: '#ffffff',
        color: INK,
      }}
    >
      <div style={{ flex: 1, display: 'flex' }}>
        <div
          style={{
            width: FIELD_WIDTH,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: ULTRAMARINE,
            color: YELLOW,
          }}
        >
          <ShapeIcon slug={slug} size={180} />
        </div>
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: INSET,
            fontSize: 26,
          }}
        >
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element -- rendered to PNG, never served as markup
            <img
              src={image.src}
              width={image.width}
              height={image.height}
              alt=""
            />
          ) : (
            'These settings couldn’t be read.'
          )}
        </div>
      </div>
      <div
        style={{
          height: STRIP_HEIGHT,
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          padding: '0 24px',
          background: INK,
          color: '#ffffff',
          fontSize: 22,
        }}
      >
        <span style={{ flex: 1, overflow: 'hidden' }}>{summary}</span>
        <span
          style={{
            fontFamily: 'Big Shoulders',
            fontSize: 26,
            textTransform: 'uppercase',
          }}
        >
          Cosplay<span style={{ color: YELLOW }}>Shapes</span>
        </span>
      </div>
    </div>,
    {
      ...PREVIEW_SIZE,
      headers,
      fonts: [
        {
          name: 'Big Shoulders',
          data: await fontData,
          weight: 900,
          style: 'normal',
        },
      ],
    },
  );
};
