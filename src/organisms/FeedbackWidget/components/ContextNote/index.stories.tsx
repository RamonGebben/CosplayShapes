import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ContextNote } from '.';

const meta = {
  component: ContextNote,
  args: {
    children:
      'Attaches this page, your current shape parameters, and browser info.',
  },
} satisfies Meta<typeof ContextNote>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
