import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Sheet } from '.';

const meta = {
  component: Sheet,
  args: { open: true, children: <p>Embed settings and preview</p> },
} satisfies Meta<typeof Sheet>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
