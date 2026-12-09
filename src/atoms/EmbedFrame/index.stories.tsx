import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { EmbedFrame } from '.';

const meta = {
  component: EmbedFrame,
  // Storybook has no embed route to load; this shows the frame itself.
  args: { title: 'An embedded pattern', height: 240, srcDoc: '<p>Embed</p>' },
} satisfies Meta<typeof EmbedFrame>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
