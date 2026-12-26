import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Legend } from '.';

const meta = {
  component: Legend,
  args: {
    guides: true,
    pages: true,
    litLabel: 'Top circumference',
    unit: 'cm',
  },
} satisfies Meta<typeof Legend>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** With edge markers on a faceted shape: which way each bevel slopes. */
export const Bevels: Story = { args: { bevels: true } };
