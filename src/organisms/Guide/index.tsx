import { useId } from 'react';
import { Chevron } from '~/atoms/Chevron';
import { Row } from '~/atoms/Row';
import { ShapeIcon } from '~/atoms/ShapeIcon';
import { Stack } from '~/atoms/Stack';
import { Display } from '~/atoms/Typography';
import type { CopySection, Question } from '~/utils/copy';
import type { ShapeSlug } from '~/utils/shapes';
import { Article, type GuideFit } from './components/Article';
import { Prose } from './components/Prose';
import { QuestionItem } from './components/QuestionItem';
import { RelatedLink } from './components/RelatedLink';
import { SectionTitle } from './components/SectionTitle';

/** A link on from the guide, marked with the shape it leads to. */
export interface GuideLink {
  href: string;
  label: string;
  shape: ShapeSlug;
}

export interface GuideProps {
  /** Left out where the page's own h1 already heads the guide. */
  heading?: string;
  /** Rendered from the copy's Markdown, which is ours, so set as HTML. */
  intro: string;
  sections: Array<CopySection>;
  questions: Array<Question>;
  links?: Array<GuideLink>;
  /** The title over the links. */
  linksHeading?: string;
  /** In the generator's settings column, or flush in the homepage's column. */
  fit?: GuideFit;
}

/**
 * A page's written guide: what it is for, how to measure and build it, and the
 * questions makers ask, with links on to related shapes.
 */
export const Guide = ({
  heading,
  intro,
  sections,
  questions,
  links = [],
  linksHeading = 'Related shapes',
  fit = 'flush',
}: GuideProps) => {
  const headingId = useId();
  return (
    <Article
      as="article"
      aria-labelledby={heading ? headingId : undefined}
      $fit={fit}
      $gap="m"
    >
      {heading && (
        <Display as="h2" id={headingId} $size={fit === 'column' ? 'm' : 'l'}>
          {heading}
        </Display>
      )}
      {intro && <Prose dangerouslySetInnerHTML={{ __html: intro }} />}
      {sections.map(section => (
        <Stack as="section" key={section.heading} $gap="s">
          <SectionTitle as="h3">{section.heading}</SectionTitle>
          <Prose dangerouslySetInnerHTML={{ __html: section.html }} />
        </Stack>
      ))}
      {questions.length > 0 && (
        <Stack as="section" $gap="s">
          <SectionTitle as="h3">Questions</SectionTitle>
          <div>
            {questions.map(({ question, html }) => (
              <QuestionItem key={question}>
                <summary>
                  <h4>{question}</h4>
                  <Chevron open={false} />
                </summary>
                <Prose dangerouslySetInnerHTML={{ __html: html }} />
              </QuestionItem>
            ))}
          </div>
        </Stack>
      )}
      {links.length > 0 && (
        <Stack as="section" $gap="s">
          <SectionTitle as="h3">{linksHeading}</SectionTitle>
          <Row as="ul" $wrap $align="stretch" $gap="xs">
            {links.map(link => (
              <li key={link.href}>
                <RelatedLink href={link.href}>
                  <ShapeIcon slug={link.shape} />
                  {link.label}
                </RelatedLink>
              </li>
            ))}
          </Row>
        </Stack>
      )}
    </Article>
  );
};
