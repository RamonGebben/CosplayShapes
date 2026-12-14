import { Stack } from '~/atoms/Stack';
import { INSTAGRAM_HANDLE, PROFILES } from '~/utils/seo';
import { TIERS, type ShapeSlug } from '~/utils/shapes';
import { Brand } from './components/Brand';
import { Category } from './components/Category';
import { Foot } from './components/Foot';
import { GroupHeading } from './components/GroupHeading';
import { Rail } from './components/Rail';

/**
 * The ultramarine rail: every shape, basic tier first, the current one in magenta. Basic categories
 * start open; complex ones start folded unless they hold the current shape.
 */
export const ShapeRail = ({ active }: { active?: ShapeSlug }) => (
  <Rail as="nav" aria-label="Shapes" $surface="primary">
    <Brand href="/">
      cosplay
      <br />
      <span>shapes</span>
    </Brand>
    {TIERS.map(tier => (
      <Stack
        as="section"
        key={tier.id}
        aria-labelledby={`rail-${tier.id}`}
        $direction={{ base: 'row', tabletLandscape: 'column' }}
        $gap="xxs"
      >
        <GroupHeading id={`rail-${tier.id}`}>{tier.name}</GroupHeading>
        {tier.categories.map(category => (
          <Category
            key={category.id}
            category={category}
            active={active}
            defaultOpen={
              tier.id === 'basic' ||
              category.shapes.some(shape => shape.slug === active)
            }
          />
        ))}
      </Stack>
    ))}
    <Foot>
      Free. Prints at 100%.
      <br />
      Helped?{' '}
      <a href={PROFILES.kofi} target="_blank" rel="noopener noreferrer">
        Tip on Ko-fi
      </a>
      <br />
      Follow{' '}
      <a href={PROFILES.instagram} target="_blank" rel="noopener noreferrer">
        {INSTAGRAM_HANDLE}
      </a>
    </Foot>
  </Rail>
);
