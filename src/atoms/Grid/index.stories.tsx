import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Box } from '~/atoms/Box';
import { Grid } from '.';

const tiles = Array.from({ length: 6 }, (_, index) => (
  <Box key={index} $padding="base" $surface="paper" $border="ink">
    Shape {index + 1}
  </Box>
));

const meta = {
  component: Grid,
  args: { children: tiles, $gap: 's' },
} satisfies Meta<typeof Grid>;

export default meta;

type Story = StoryObj<typeof meta>;

/** As many tiles as fit, none narrower than 230px: the picker. */
export const AutoFill: Story = { args: { $minItemWidth: '230px' } };

/** Two across on phones, four past mobile: the feedback kind picker. */
export const Columns: Story = {
  args: { $columns: { base: 2, mobile: 4 } },
};

/** No columns: a single column with even gaps, like a form's fields. */
export const FormFields: Story = { args: { $gap: 'base' } };
