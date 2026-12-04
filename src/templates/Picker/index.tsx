import { DisplayTitle } from '~/atoms/DisplayTitle';
import type { ReactNode } from 'react';
import { PROFILES } from '~/utils/seo';
import { TIERS } from '~/utils/shapes';
import { Category } from './components/Category';
import { Credits } from './components/Credits';
import { Facts } from './components/Facts';
import { Field } from './components/Field';
import { Frame } from './components/Frame';
import { Groups } from './components/Groups';
import { Headline } from './components/Headline';
import { Intro } from './components/Intro';
import { Lead } from './components/Lead';
import { ShapeTile } from './components/ShapeTile';
import { TierHeader } from './components/TierHeader';
import { TierSummary } from './components/TierSummary';
import { TileGrid } from './components/TileGrid';

/** The maker's credit and Ko-fi tip link, shown in the intro or at the foot of the page. */
const credit = (
  <>
    <p>
      Made with{' '}
      <span role="img" aria-label="love">
        ❤️
      </span>{' '}
      by{' '}
      <a href={PROFILES.instagram} target="_blank" rel="noopener noreferrer">
        @kernel.cosplay
      </a>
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
      <DisplayTitle as="p" $size="xl">
        cosplay
        <br />
        <span>shapes</span>
      </DisplayTitle>
      <Headline>{heading}</Headline>
      <Lead>
        Free pattern templates for cosplay and props. Pick a shape, enter your
        measurements and print it true to scale on A4, Letter or a larger sheet,
        or send an SVG to your cutter.
      </Lead>
      <Facts>
        <li>EVA foam, fabric, Worbla, paper or cardstock, and cardboard</li>
        <li>Allows for foam thickness and seam allowance</li>
        <li>Free, with nothing to sign up for</li>
      </Facts>
      <Credits $placement="intro">{credit}</Credits>
    </Intro>
    <Groups aria-label="Shapes">
      {TIERS.map(tier => (
        <section key={tier.id} aria-labelledby={`tier-${tier.id}`}>
          <TierHeader>
            <DisplayTitle as="h2" id={`tier-${tier.id}`} $size="l">
              {tier.name}
            </DisplayTitle>
            <TierSummary>{tier.summary}</TierSummary>
          </TierHeader>
          {tier.categories.map(category => (
            <Category
              key={category.id}
              category={category}
              defaultOpen={tier.id === 'basic'}
            >
              <TileGrid>
                {category.shapes.map(shape => (
                  <li key={shape.slug}>
                    <ShapeTile shape={shape} />
                  </li>
                ))}
              </TileGrid>
            </Category>
          ))}
        </section>
      ))}
      {guide}
    </Groups>
    <Credits $placement="footer">{credit}</Credits>
  </Frame>
);
