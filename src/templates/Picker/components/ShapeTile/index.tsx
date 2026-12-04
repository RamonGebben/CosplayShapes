import type { Shape } from '~/utils/shapes';
import { Example } from './components/Example';
import { ExampleArt } from './components/ExampleArt';
import { Name } from './components/Name';
import { TileLink } from './components/TileLink';

/**
 * A shape's finished form beside the flat pieces it becomes, its name
 * underneath, linking to its generator.
 */
export const ShapeTile = ({ shape }: { shape: Shape }) => (
  <TileLink href={`/${shape.slug}`}>
    <ExampleArt slug={shape.slug} name={shape.name} />
    <Name>{shape.name}</Name>
    <Example>Example: {shape.example.toLowerCase()}</Example>
  </TileLink>
);
