import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { StructuredData } from '~/atoms/StructuredData';
import { Guide } from '~/organisms/Guide';
import { Reading } from '~/templates/Reading';
import {
  materialCopy,
  materialSlugs,
  patternCopy,
  patternSlugs,
} from '~/utils/copy';
import { initialState } from '~/utils/generatorState';
import { getMaterial } from '~/utils/materials';
import { SITE, materialPath, patternLink, shapePath } from '~/utils/seo';
import { toSearch } from '~/utils/shareUrl';
import { SHAPES, type ShapeSlug } from '~/utils/shapes';
import { breadcrumbSchema, faqSchema } from '~/utils/structuredData';

export const generateStaticParams = () =>
  materialSlugs().map(material => ({ material }));

const findCopy = (slug: string) =>
  materialSlugs().includes(slug) ? materialCopy(slug) : undefined;

export const generateMetadata = async ({
  params,
}: PageProps<'/materials/[material]'>): Promise<Metadata> => {
  const { material } = await params;
  const copy = findCopy(material);
  if (!copy) return {};
  const { title, description, keywords } = copy.meta;
  const url = materialPath(material);
  return {
    title,
    description,
    keywords,
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      siteName: SITE.name,
      title,
      description,
      url,
      locale: 'en',
    },
    twitter: { card: 'summary_large_image', title, description },
  };
};

/** Built ahead; the build fails if it reads the request, and an unknown slug answers 404. */
export const ensureStatic = 'navigation';

const MaterialPage = async ({ params }: PageProps<'/materials/[material]'>) => {
  const { material } = await params;
  const copy = findCopy(material);
  if (!copy) notFound();
  const { meta, intro, sections, questions } = copy;
  const { name } = getMaterial(meta.material);
  const faq = faqSchema(questions);
  // Every shape opens as its own example with this material chosen, written
  // out in full so options a bare link would read as old links' defaults keep
  // the example's values. The use pages keep their own preset, so they link
  // plainly. The unit and paper stay out, so the maker's own carry over (the
  // sizes read as the default cm and convert).
  const shapeHref = (slug: ShapeSlug) => {
    const query = new URLSearchParams(
      toSearch(initialState(slug, { material: meta.material })),
    );
    query.delete('unit');
    query.delete('paper');
    return `${shapePath(slug)}?${query.toString()}`;
  };
  return (
    <>
      <StructuredData
        data={breadcrumbSchema([
          { name: meta.heading, path: materialPath(material) },
        ])}
      />
      {faq && <StructuredData data={faq} />}
      <Reading heading={meta.heading}>
        <Guide
          intro={intro}
          sections={sections}
          questions={questions}
          links={[
            ...patternSlugs().map(slug => {
              const pattern = patternCopy(slug).meta;
              return patternLink(slug, pattern.name, pattern.shape);
            }),
            ...SHAPES.map(shape => ({
              href: shapeHref(shape.slug),
              label: `${shape.name} pattern`,
              shape: shape.slug,
            })),
          ]}
          linksHeading={`Start a pattern in ${name}`}
        />
      </Reading>
    </>
  );
};

export default MaterialPage;
