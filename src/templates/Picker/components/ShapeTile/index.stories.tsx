import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { getShape } from '~/utils/shapes';
import { ShapeTile } from '.';

const meta = {
  component: ShapeTile,
  args: { shape: getShape('dome') },
} satisfies Meta<typeof ShapeTile>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
