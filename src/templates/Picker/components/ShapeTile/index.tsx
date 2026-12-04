import { Caption, Heading } from '~/atoms/Typography';
import type { Shape } from '~/utils/shapes';
import { ExampleArt } from './components/ExampleArt';
import { TileLink } from './components/TileLink';

/**
 * A shape's finished form beside the flat pieces it becomes, its name
 * underneath, linking to its generator.
 */
export const ShapeTile = ({ shape }: { shape: Shape }) => (
  <TileLink href={`/${shape.slug}`}>
    <ExampleArt slug={shape.slug} name={shape.name} />
    <Heading as="span">{shape.name}</Heading>
    <Caption as="span">Example: {shape.example.toLowerCase()}</Caption>
  </TileLink>
);
