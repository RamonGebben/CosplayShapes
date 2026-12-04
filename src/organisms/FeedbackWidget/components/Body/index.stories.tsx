import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Body } from '.';

const meta = {
  component: Body,
  args: { children: <p>Form content</p> },
} satisfies Meta<typeof Body>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
