import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Dialog } from '.';

const meta = {
  component: Dialog,
  args: {
    open: true,
    children: <p style={{ padding: 16 }}>Dialog body</p>,
  },
} satisfies Meta<typeof Dialog>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
