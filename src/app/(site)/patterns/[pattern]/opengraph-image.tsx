import { notFound } from 'next/navigation';
import { patternCopy, patternSlugs } from '~/utils/copy';
import { OG_SIZE, renderOgCard } from '../../../_og/card';

export const alt = 'A CosplayShapes pattern template for a cosplay build';
export const size = OG_SIZE;
export const contentType = 'image/png';

export const generateStaticParams = () =>
  patternSlugs().map(pattern => ({ pattern }));

const Image = async ({ params }: { params: Promise<{ pattern: string }> }) => {
  const { pattern } = await params;
  if (!patternSlugs().includes(pattern)) notFound();
  const { name, shape } = patternCopy(pattern).meta;
  return renderOgCard({
    heading: `${name} pattern`,
    detail: 'Your measurements as a tiled, true-scale PDF.',
    shapes: [shape],
  });
};

export default Image;
