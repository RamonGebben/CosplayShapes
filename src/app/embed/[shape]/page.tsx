import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { SHAPES, getShape, isShapeSlug } from '~/utils/shapes';
import { EmbedFromQuery } from './EmbedFromQuery';

export const generateStaticParams = () =>
  SHAPES.map(shape => ({ shape: shape.slug }));

export const generateMetadata = async ({
  params,
}: PageProps<'/embed/[shape]'>): Promise<Metadata> => {
  const { shape } = await params;
  if (!isShapeSlug(shape)) return {};
  return { title: `${getShape(shape).name} pattern` };
};

/** Built ahead like the generator page; the query is read in the browser. */
export const ensureStatic = 'navigation';

const ShapeEmbed = async ({
  params,
}: Pick<PageProps<'/embed/[shape]'>, 'params'>) => {
  const { shape } = await params;
  if (!isShapeSlug(shape)) notFound();
  // No example as the fallback: it would tell the host it was ready with
  // settings the embed isn't showing.
  return (
    <Suspense>
      <EmbedFromQuery key={shape} slug={shape} />
    </Suspense>
  );
};

const EmbedPage = ({ params }: PageProps<'/embed/[shape]'>) => (
  <Suspense>
    <ShapeEmbed params={params} />
  </Suspense>
);

export default EmbedPage;
