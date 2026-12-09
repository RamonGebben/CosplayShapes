import type { Metadata } from 'next';
import { EmbedFrame } from '~/atoms/EmbedFrame';
import { Stack } from '~/atoms/Stack';
import { StructuredData } from '~/atoms/StructuredData';
import { Caption } from '~/atoms/Typography';
import { Guide } from '~/organisms/Guide';
import { Reading } from '~/templates/Reading';
import { embedCopy, patternCopy, patternSlugs } from '~/utils/copy';
import { EMBED_SANDBOX, embedUrl } from '~/utils/embedSnippet';
import { initialState } from '~/utils/generatorState';
import { EMBED_GUIDE_PATH, SITE, patternLink } from '~/utils/seo';
import { toSearch } from '~/utils/shareUrl';
import { breadcrumbSchema, faqSchema } from '~/utils/structuredData';

export const generateMetadata = (): Metadata => {
  const { title, description, keywords } = embedCopy().meta;
  return {
    title,
    description,
    keywords,
    alternates: { canonical: EMBED_GUIDE_PATH },
    openGraph: {
      type: 'article',
      siteName: SITE.name,
      title,
      description,
      url: EMBED_GUIDE_PATH,
      locale: 'en',
    },
    twitter: { card: 'summary_large_image', title, description },
  };
};

/** The demo: the cone's example, in resize mode so readers can try it. */
const DEMO_SRC = embedUrl({
  slug: 'cone',
  search: toSearch(initialState('cone')),
  mode: 'edit',
  theme: 'auto',
  origin: '',
});

/** How to put a pattern on another site, with a live embed to try. */
const EmbedGuidePage = () => {
  const { meta, intro, sections, questions } = embedCopy();
  const faq = faqSchema(questions);
  return (
    <>
      <StructuredData
        data={breadcrumbSchema([
          { name: meta.heading, path: EMBED_GUIDE_PATH },
        ])}
      />
      {faq && <StructuredData data={faq} />}
      <Reading heading={meta.heading}>
        <Stack as="figure" $gap="xs">
          <EmbedFrame
            src={DEMO_SRC}
            title="An embedded cone pattern you can resize"
            height={480}
            loading="lazy"
            sandbox={EMBED_SANDBOX}
          />
          <Caption as="figcaption">
            A live embed, set so readers can resize it. Change the sizes, turn
            the model, download the PDF.
          </Caption>
        </Stack>
        <Guide
          intro={intro}
          sections={sections}
          questions={questions}
          links={patternSlugs().map(slug => {
            const pattern = patternCopy(slug).meta;
            return patternLink(slug, pattern.name, pattern.shape);
          })}
          linksHeading="Patterns to embed"
        />
      </Reading>
    </>
  );
};

export default EmbedGuidePage;
