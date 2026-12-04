import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Reading } from '.';

const meta = {
  component: Reading,
  args: {
    heading: 'EVA foam patterns',
    children: <p>How foam thickness changes a pattern.</p>,
  },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Reading>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
