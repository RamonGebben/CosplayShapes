import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { RailList } from '.';

const meta = {
  component: RailList,
  args: {
    as: 'ul',
    $open: true,
    $direction: { base: 'row', tabletLandscape: 'column' },
    $gap: 'xxs',
    children: (
      <>
        <li>Cone</li>
        <li>Cylinder</li>
      </>
    ),
  },
} satisfies Meta<typeof RailList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
