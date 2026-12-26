import type { ShapeSlug } from '~/utils/shapes';

export const SHAPE_ICON_PATHS: Record<ShapeSlug, string> = {
  cylinder:
    'M4 5.5a7 2.5 0 1 0 14 0a7 2.5 0 1 0 -14 0M4 5.5v11c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-11',
  'angled-cylinder':
    'M4 8.5c0-1.6 3.1-4.5 7-5.5s7 .4 7 2v11c0 1.4-3.1 2.5-7 2.5s-7-1.1-7-2.5v-7.5Z',
  elbow: 'M3 20V12a9 9 0 0 1 9-9h8M9 20v-8a3 3 0 0 1 3-3h8M3 20h6M20 3v6',
  'curved-horn': 'M3 20c0-9 5-15 16-17-6 3-9 9-9 17H3Z',
  cone: 'M11 2 4 16.5c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5L11 2Z',
  'truncated-cone':
    'M6 5a5 2 0 1 0 10 0a5 2 0 1 0 -10 0M6 5 4 16.5c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5L16 5',
  'cone-hat':
    'M11 2 6.5 14.5M11 2l4.5 12.5M2 16a9 2.8 0 1 0 18 0a9 2.8 0 1 0 -18 0',
  'curled-cone-hat':
    'M6.5 14.5C7.5 8 10 4 14 4c2.5 0 4 1.5 5 3-2-1-4-.8-5.2.5-1.3 1.4-1.3 4.5 1.7 7M2 16a9 2.8 0 1 0 18 0a9 2.8 0 1 0 -18 0',
  'bowed-cylinder':
    'M6 4a5 1.5 0 1 0 10 0a5 1.5 0 1 0 -10 0M6 4Q1 11 6 18c0 .8 2.2 1.5 5 1.5s5-.7 5-1.5Q21 11 16 4M3.5 11c0 1.1 3.4 2 7.5 2s7.5-.9 7.5-2',
  dome: 'M3 15.5a8 8 0 0 1 16 0M3 15.5a8 2.5 0 1 0 16 0a8 2.5 0 1 0 -16 0',
  'pointed-dome':
    'M3 15.5C3 10 6.5 6 11 2c4.5 4 8 8 8 13.5M3 15.5a8 2.5 0 1 0 16 0a8 2.5 0 1 0 -16 0',
  'hat-dome':
    'M2 13c0-5 4-9 9-9s9 4 9 9c0 1.4-1.2 2.5-2.6 2.5H4.6C3.2 15.5 2 14.4 2 13ZM8 15.5v3h6v-3',
  sphere:
    'M3 11a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M3 11a8 3 0 1 0 16 0a8 3 0 1 0 -16 0',
  ellipsoid:
    'M2 11a9 6 0 1 0 18 0a9 6 0 1 0 -18 0M2 11a9 2.5 0 1 0 18 0a9 2.5 0 1 0 -18 0',
  capsule:
    'M7 6a4 4 0 0 1 8 0v10a4 4 0 0 1-8 0V6Zm0 0a4 1.5 0 0 0 8 0M7 16a4 1.5 0 0 0 8 0',
  'paraboloid-dish':
    'M2 7a9 2.5 0 1 0 18 0a9 2.5 0 1 0 -18 0M2 7c0 6.5 4.5 12 9 12s9-5.5 9-12',
  box: 'M4 7l7-4 7 4v9l-7 4-7-4V7Zm0 0 7 4 7-4M11 11v9',
  pyramid: 'M11 2 3 16.5l8 3.5 8-3.5L11 2Zm0 0v18',
  prism: 'M7 3h8l4 3.5v11L15 20H7l-4-2.5v-11L7 3Zm0 0v17M15 3v17',
  'tapered-prism':
    'M8 3h6l2.5 3L19 17.5 15 20H7l-4-2.5L5.5 6 8 3Zm0 0-1 17M14 3l1 17',
  'brilliant-cut':
    'M7 4h8l5 5-9 11L2 9l5-5ZM2 9h18M7 4 5.5 9 11 20l5.5-11L15 4',
  'crystal-point': 'M7 7l4-5 4 5v12l-4 1.5L7 19V7Zm0 0 4 2 4-2M11 9v11.5',
  'step-cut':
    'M6 4h10l3 3v8l-3 3H6l-3-3V7l3-3Zm2.5 3.5h5l1.5 1.5v4l-1.5 1.5h-5L7 13V9l1.5-1.5Z',
  bipyramid:
    'M11 2 3 11l8 9 8-9-8-9ZM3 11l5 1.5h6l5-1.5M11 2 8 12.5l3 7.5 3-7.5L11 2',
  'polyhedron-die':
    'M11 2l5.3 1.7 3.3 4.5v5.6l-3.3 4.5L11 20l-5.3-1.7-3.3-4.5V8.2l3.3-4.5L11 2Zm0 4.4 4.4 3.2-1.7 5.1H8.3L6.6 9.6 11 6.4ZM11 6.4V2m4.4 7.6 4.2-1.4m-5.9 6.5 2.6 3.6m-8-3.6-2.6 3.6m.9-8.7-4.2-1.4',
};

/** A line drawing of the shape, stroked in the current text colour. */
export const ShapeIcon = ({
  slug,
  size = 22,
}: {
  slug: ShapeSlug;
  size?: number;
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 22 22"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={SHAPE_ICON_PATHS[slug]} />
  </svg>
);

/**
 * The icon as an SVG data URI, for CSS that draws it where markup can't be
 * added, such as before a link in copy rendered from Markdown.
 */
export const shapeIconUri = (slug: ShapeSlug) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 22 22' fill='none' stroke='black' stroke-width='1.5' stroke-linejoin='round'><path d='${SHAPE_ICON_PATHS[slug]}'/></svg>`,
  )}")`;
