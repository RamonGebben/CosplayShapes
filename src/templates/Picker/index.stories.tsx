import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Picker } from '.';

const meta = {
  component: Picker,
  args: { heading: 'Printable cosplay patterns, drawn to your measurements' },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Picker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
