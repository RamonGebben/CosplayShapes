import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { StructuredData } from '~/atoms/StructuredData';
import { Guide } from '~/organisms/Guide';
import { Generator } from '~/templates/Generator';
import { patternCopy, patternSlugs, patternsOf } from '~/utils/copy';
import { SITE, patternLink, patternPath, shapeLinks } from '~/utils/seo';
import {
  breadcrumbSchema,
  faqSchema,
  shapeCrumb,
  webApplicationSchema,
} from '~/utils/structuredData';
import { GeneratorFromQuery } from '../../[shape]/GeneratorFromQuery';

export const generateStaticParams = () =>
  patternSlugs().map(pattern => ({ pattern }));

/** The pattern's own copy, or nothing for a slug without a file. */
const findCopy = (slug: string) =>
  patternSlugs().includes(slug) ? patternCopy(slug) : undefined;

export const generateMetadata = async ({
  params,
}: PageProps<'/patterns/[pattern]'>): Promise<Metadata> => {
  const { pattern } = await params;
  const copy = findCopy(pattern);
  if (!copy) return {};
  const { title, description, keywords } = copy.meta;
  const url = patternPath(pattern);
  return {
    title,
    description,
    keywords,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      siteName: SITE.name,
      title,
      description,
      url,
      locale: 'en',
    },
    twitter: { card: 'summary_large_image', title, description },
  };
};

/** Built ahead like the shape pages; an unknown slug answers 404. */
export const ensureStatic = 'navigation';

const PatternGenerator = async ({
  params,
}: Pick<PageProps<'/patterns/[pattern]'>, 'params'>) => {
  const { pattern } = await params;
  const copy = findCopy(pattern);
  if (!copy) notFound();
  const { meta, intro, sections, questions } = copy;
  const { shape, name, preset } = meta;
  const faq = faqSchema(questions);
  const guide = (
    <Guide
      heading={meta.heading}
      intro={intro}
      sections={sections}
      questions={questions}
      links={[
        ...shapeLinks([shape]),
        ...patternsOf(shape)
          .filter(slug => slug !== pattern)
          .map(slug => patternLink(slug, patternCopy(slug).meta.name, shape)),
        ...shapeLinks(meta.related),
      ]}
      linksHeading="Related patterns"
      fit="column"
    />
  );
  const generator = {
    slug: shape,
    guide,
    preset,
    title: name,
    path: patternPath(pattern),
  };
  return (
    <>
      <StructuredData
        data={webApplicationSchema({
          name: `${name} pattern`,
          path: patternPath(pattern),
          meta,
        })}
      />
      <StructuredData
        data={breadcrumbSchema([
          shapeCrumb(shape),
          { name: `${name} pattern`, path: patternPath(pattern) },
        ])}
      />
      {faq && <StructuredData data={faq} />}
      <Suspense fallback={<Generator key={pattern} {...generator} />}>
        <GeneratorFromQuery key={pattern} {...generator} />
      </Suspense>
    </>
  );
};

const PatternPage = ({ params }: PageProps<'/patterns/[pattern]'>) => (
  <Suspense>
    <PatternGenerator params={params} />
  </Suspense>
);

export default PatternPage;
