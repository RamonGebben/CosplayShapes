import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { TabButton } from '.';

const meta = {
  component: TabButton,
  args: { children: 'Feedback' },
} satisfies Meta<typeof TabButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
