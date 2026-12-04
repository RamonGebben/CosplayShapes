import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Message } from '.';

const meta = {
  component: Message,
  args: { children: 'Around the widest part of the head.' },
} satisfies Meta<typeof Message>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Hint: Story = {};

export const Error: Story = {
  args: {
    $tone: 'error',
    $weight: 'bold',
    children: 'Enter a length greater than 0.',
  },
};
