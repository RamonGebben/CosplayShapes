import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Field } from '.';

const meta = {
  component: Field,
  args: { children: <span>Field content</span> },
} satisfies Meta<typeof Field>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
