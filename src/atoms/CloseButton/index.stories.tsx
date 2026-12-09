import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { CloseButton } from '.';

const meta = {
  component: CloseButton,
  args: {
    'aria-label': 'Close feedback',
    children: '×',
  },
  parameters: {
    backgrounds: { default: 'dark' },
  },
} satisfies Meta<typeof CloseButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
