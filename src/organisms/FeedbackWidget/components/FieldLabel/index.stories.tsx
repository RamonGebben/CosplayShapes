import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { FieldLabel } from '.';

const meta = {
  component: FieldLabel,
  args: { children: 'Message' },
} satisfies Meta<typeof FieldLabel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
