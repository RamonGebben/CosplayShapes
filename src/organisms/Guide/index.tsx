import { useId } from 'react';
import { Chevron } from '~/atoms/Chevron';
import { DisplayTitle } from '~/atoms/DisplayTitle';
import { ShapeIcon } from '~/atoms/ShapeIcon';
import type { CopySection, Question } from '~/utils/copy';
import { shapePath } from '~/utils/seo';
import type { Shape } from '~/utils/shapes';
import { Article, type GuideFit } from './components/Article';
import { Prose } from './components/Prose';
import { QuestionItem } from './components/QuestionItem';
import { Related } from './components/Related';
import { RelatedLink } from './components/RelatedLink';
import { Section } from './components/Section';

export interface GuideProps {
  heading: string;
  /** Rendered from the copy's Markdown, which is ours, so set as HTML. */
  intro: string;
  sections: Array<CopySection>;
  questions: Array<Question>;
  related?: Array<Shape>;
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
  related = [],
  fit = 'flush',
}: GuideProps) => {
  const headingId = useId();
  return (
    <Article aria-labelledby={headingId} $fit={fit}>
      <DisplayTitle as="h2" id={headingId} $size="l">
        {heading}
      </DisplayTitle>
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
      {related.length > 0 && (
        <Section>
          <h3>Related shapes</h3>
          <Related>
            {related.map(shape => (
              <li key={shape.slug}>
                <RelatedLink href={shapePath(shape.slug)}>
                  <ShapeIcon slug={shape.slug} />
                  {shape.name} pattern
                </RelatedLink>
              </li>
            ))}
          </Related>
        </Section>
      )}
    </Article>
  );
};
