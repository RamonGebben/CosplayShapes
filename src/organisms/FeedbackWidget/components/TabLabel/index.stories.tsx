import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { TabLabel } from '.';

const meta = {
  component: TabLabel,
  args: { children: 'Feedback' },
} satisfies Meta<typeof TabLabel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
