import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ErrorBanner } from '.';

const meta = {
  component: ErrorBanner,
  args: {
    role: 'alert',
    children: 'Could not send feedback right now. Please try again later.',
  },
} satisfies Meta<typeof ErrorBanner>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
