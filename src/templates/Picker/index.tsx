import type { ReactNode } from 'react';
import { Grid } from '~/atoms/Grid';
import { Section } from '~/atoms/Section';
import { Caption, Display, Lead } from '~/atoms/Typography';
import { INSTAGRAM_HANDLE, MAKER, PROFILES } from '~/utils/seo';
import { TIERS } from '~/utils/shapes';
import { Category } from './components/Category';
import { Credits } from './components/Credits';
import { Facts } from './components/Facts';
import { Field } from './components/Field';
import { Frame } from './components/Frame';
import { Intro } from './components/Intro';
import { ShapeTile } from './components/ShapeTile';
import { TierHeader } from './components/TierHeader';

/** The maker's credit, the Instagram ask and the Ko-fi tip link, shown in the intro or at the foot of the page. */
const credit = (
  <>
    <p>
      Made with{' '}
      <span role="img" aria-label="love">
        ❤️
      </span>{' '}
      by{' '}
      <a href={MAKER.instagram} target="_blank" rel="noopener noreferrer">
        {MAKER.handle}
      </a>
    </p>
    <p>
      Made something? Tag{' '}
      <a href={PROFILES.instagram} target="_blank" rel="noopener noreferrer">
        {INSTAGRAM_HANDLE}
      </a>{' '}
      on Instagram
    </p>
    <p>
      Helped?{' '}
      <a href={PROFILES.kofi} target="_blank" rel="noopener noreferrer">
        Leave a tip
      </a>{' '}
      on Ko-fi
    </p>
  </>
);

/**
 * The shape picker: every shape with the flat pattern it becomes, then the
 * page's written guide.
 */
export const Picker = ({
  heading,
  guide,
}: {
  /** The page's h1, in the words people search with. */
  heading: string;
  guide?: ReactNode;
}) => (
  <Frame>
    <Intro>
      <Field aria-hidden="true" />
      {/* The wordmark is the brand, not the page's heading. */}
      <Display as="p">
        cosplay
        <br />
        <span>shapes</span>
      </Display>
      <Lead as="h1" $weight="bold" $measure={24}>
        {heading}
      </Lead>
      <Lead $measure={34}>
        Free pattern templates for cosplay and props. Pick a shape, enter your
        measurements and print it true to scale on A4, Letter or a larger sheet,
        or send an SVG to your cutter.
      </Lead>
      <Facts as="ul" $gap="xs">
        <li>EVA foam, fabric, Worbla, paper or cardstock, and cardboard</li>
        <li>Allows for foam thickness and seam allowance</li>
        <li>Free, with nothing to sign up for</li>
      </Facts>
      <Credits $placement="intro">{credit}</Credits>
    </Intro>
    <Section
      as="main"
      aria-label="Shapes"
      $gap={{ base: 'xl', tabletLandscape: 'l' }}
    >
      {TIERS.map(tier => (
        <section key={tier.id} aria-labelledby={`tier-${tier.id}`}>
          <TierHeader
            as="header"
            $wrap
            $align="baseline"
            $columnGap="m"
            $rowGap="xs"
          >
            <Display as="h2" id={`tier-${tier.id}`} $size="l">
              {tier.name}
            </Display>
            <Caption>{tier.summary}</Caption>
          </TierHeader>
          {tier.categories.map(category => (
            <Category
              key={category.id}
              category={category}
              defaultOpen={tier.id === 'basic'}
            >
              <Grid as="ul" $minItemWidth="230px" $gap="base">
                {category.shapes.map(shape => (
                  <li key={shape.slug}>
                    <ShapeTile shape={shape} />
                  </li>
                ))}
              </Grid>
            </Category>
          ))}
        </section>
      ))}
      {guide}
    </Section>
    <Credits $placement="footer">{credit}</Credits>
  </Frame>
);
