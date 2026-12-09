'use client';

import { Grid } from '~/atoms/Grid';
import { Section } from '~/atoms/Section';
import { ShapeIcon } from '~/atoms/ShapeIcon';
import { Caption, Heading, Small } from '~/atoms/Typography';
import { parseEmbedParams, postToParent } from '~/utils/embedProtocol';
import { embedUrl } from '~/utils/embedSnippet';
import { initialState } from '~/utils/generatorState';
import { patternSummary } from '~/utils/patternText';
import { SHAPES, type ShapeSlug } from '~/utils/shapes';
import { toSearch, type Search } from '~/utils/shareUrl';
import { Choice } from './components/Choice';

export interface EmbedPickerProps {
  /** The picker's query; its embed params carry over to the chosen shape. */
  search: Search;
  /** Where the chosen shape's embed opens; the page replaces itself by default. */
  onOpen?: (href: string) => void;
}

const openInPlace = (href: string) => window.location.replace(href);

/**
 * A new, empty embed: pick a shape and it opens with that shape's example
 * settings, which the host hears about as a `change` so it can save them.
 */
export const EmbedPicker = ({
  search,
  onOpen = openInPlace,
}: EmbedPickerProps) => {
  const pick = (slug: ShapeSlug) => {
    const state = initialState(slug);
    const settings = toSearch(state);
    postToParent({
      type: 'change',
      shape: slug,
      search: settings,
      summary: patternSummary(state),
    });
    const { mode, theme, layout } = parseEmbedParams(search);
    onOpen(
      embedUrl({ slug, search: settings, mode, theme, layout, origin: '' }),
    );
  };
  return (
    <Section as="main" $inset="panel" $padding="base" $gap="s">
      <Heading as="h1">Pick a shape</Heading>
      <Caption>It starts with the example sizes; change them after.</Caption>
      <Grid $minItemWidth="112px" $gap="s">
        {SHAPES.map(shape => (
          <Choice
            key={shape.slug}
            as="button"
            type="button"
            $align="center"
            $gap="xs"
            $padding="s"
            onClick={() => pick(shape.slug)}
          >
            <ShapeIcon slug={shape.slug} size={36} />
            <Small as="span" $weight="bold" $align="center">
              {shape.name}
            </Small>
          </Choice>
        ))}
      </Grid>
    </Section>
  );
};
