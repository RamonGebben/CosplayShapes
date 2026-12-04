import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Honeypot } from '.';

const meta = {
  component: Honeypot,
  args: { children: 'Hidden field' },
} satisfies Meta<typeof Honeypot>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
