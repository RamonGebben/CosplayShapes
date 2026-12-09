import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Code } from '.';

const meta = {
  component: Code,
  args: {
    readOnly: true,
    rows: 4,
    value:
      '<iframe\n  src="https://cosplayshapes.com/embed/cone?v=1"\n  width="640" height="400"></iframe>',
    'aria-label': 'Embed code',
  },
} satisfies Meta<typeof Code>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
