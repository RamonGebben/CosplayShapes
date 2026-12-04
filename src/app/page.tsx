import { StructuredData } from '~/atoms/StructuredData';
import { Guide } from '~/organisms/Guide';
import { Picker } from '~/templates/Picker';
import { homeCopy } from '~/utils/copy';
import {
  faqSchema,
  shapeListSchema,
  webApplicationSchema,
  websiteSchema,
} from '~/utils/structuredData';

const HomePage = () => {
  const { meta, intro, sections, questions } = homeCopy();
  const faq = faqSchema(questions);
  return (
    <>
      <StructuredData data={websiteSchema()} />
      <StructuredData data={webApplicationSchema()} />
      <StructuredData data={shapeListSchema()} />
      {faq && <StructuredData data={faq} />}
      <Picker
        heading={meta.heading}
        guide={
          <Guide
            heading={meta.guideHeading}
            intro={intro}
            sections={sections}
            questions={questions}
          />
        }
      />
    </>
  );
};

export default HomePage;
