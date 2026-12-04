import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { SectionTitle } from '.';

const meta = {
  component: SectionTitle,
  args: { as: 'h3', children: 'How to measure' },
} satisfies Meta<typeof SectionTitle>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
