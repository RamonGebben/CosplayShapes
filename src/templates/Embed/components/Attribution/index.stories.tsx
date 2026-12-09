import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Caption } from '~/atoms/Typography';
import { Attribution } from '.';

const meta = {
  component: Attribution,
  render: () => (
    <Attribution as="a" href="/cone" $gap="s">
      <b>
        Cosplay<span>Shapes</span>
      </b>
      <Caption as="span" $tone="inherit" $weight="bold">
        Open full pattern ↗
      </Caption>
    </Attribution>
  ),
} satisfies Meta<typeof Attribution>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Dark: Story = { parameters: { colorMode: 'dark' } };
