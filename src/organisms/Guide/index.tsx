import { useId } from 'react';
import { Chevron } from '~/atoms/Chevron';
import { DisplayTitle } from '~/atoms/DisplayTitle';
import { ShapeIcon } from '~/atoms/ShapeIcon';
import type { CopySection, Question } from '~/utils/copy';
import type { ShapeSlug } from '~/utils/shapes';
import { Article, type GuideFit } from './components/Article';
import { Prose } from './components/Prose';
import { QuestionItem } from './components/QuestionItem';
import { Related } from './components/Related';
import { RelatedLink } from './components/RelatedLink';
import { Section } from './components/Section';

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
    <Article aria-labelledby={heading ? headingId : undefined} $fit={fit}>
      {heading && (
        <DisplayTitle as="h2" id={headingId} $size="l">
          {heading}
        </DisplayTitle>
      )}
      {intro && <Prose dangerouslySetInnerHTML={{ __html: intro }} />}
      {sections.map(section => (
        <Section key={section.heading}>
          <h3>{section.heading}</h3>
          <Prose dangerouslySetInnerHTML={{ __html: section.html }} />
        </Section>
      ))}
      {questions.length > 0 && (
        <Section>
          <h3>Questions</h3>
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
        </Section>
      )}
      {links.length > 0 && (
        <Section>
          <h3>{linksHeading}</h3>
          <Related>
            {links.map(link => (
              <li key={link.href}>
                <RelatedLink href={link.href}>
                  <ShapeIcon slug={link.shape} />
                  {link.label}
                </RelatedLink>
              </li>
            ))}
          </Related>
        </Section>
      )}
    </Article>
  );
};
