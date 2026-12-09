import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { BarButton } from '.';

const meta = {
  component: BarButton,
  args: { $variant: 'primary', children: 'Download PDF' },
} satisfies Meta<typeof BarButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {};

export const Secondary: Story = {
  args: { $variant: 'secondary', children: 'Settings' },
};
