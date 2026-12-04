import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Box } from '~/atoms/Box';
import { Stack } from '.';

const items = ['Cone', 'Cylinder', 'Sphere'].map(name => (
  <Box key={name} $padding="s" $surface="paper" $border="ink">
    {name}
  </Box>
));

const meta = {
  component: Stack,
  args: { children: items, $gap: 's' },
  argTypes: {
    $align: {
      control: 'select',
      options: [undefined, 'start', 'center', 'end', 'stretch'],
    },
  },
} satisfies Meta<typeof Stack>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** A row on phones, a column past tablet landscape: the rail's tiers. */
export const FlipsOnPhones: Story = {
  args: { $direction: { base: 'row', tabletLandscape: 'column' } },
};

export const AsList: Story = {
  args: {
    as: 'ul',
    $gap: 'xs',
    children: ['Free', 'No sign-up', 'Prints at 100%'].map(fact => (
      <li key={fact}>{fact}</li>
    )),
  },
};
