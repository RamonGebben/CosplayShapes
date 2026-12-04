import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Picker } from '.';

const meta = {
  component: Picker,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Picker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
