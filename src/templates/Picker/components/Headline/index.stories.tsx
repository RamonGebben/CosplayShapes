import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Headline } from '.';

const meta = {
  component: Headline,
  args: { children: 'Printable cosplay patterns, drawn to your measurements' },
} satisfies Meta<typeof Headline>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
