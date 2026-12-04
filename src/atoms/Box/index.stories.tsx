import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Box } from '.';

const meta = {
  component: Box,
  args: {
    children: 'Measure around the widest part of the head.',
    $padding: 'base',
    $surface: 'paper',
    $border: 'ink',
  },
  argTypes: {
    $surface: {
      control: 'select',
      options: ['page', 'paper', 'primary', 'ink', 'highlight', 'error'],
    },
    $border: { control: 'select', options: [undefined, 'ink', 'hairline'] },
    $borderSides: {
      control: 'select',
      options: ['all', 'top', 'bottom', 'block'],
    },
  },
} satisfies Meta<typeof Box>;

export default meta;

type Story = StoryObj<typeof meta>;

export const PaperCard: Story = {};

export const Highlight: Story = {
  args: {
    children: 'The pattern changed. Print it again before cutting.',
    $surface: 'highlight',
    $border: undefined,
    $paddingX: 's',
    $paddingY: 's',
  },
};

export const Ruled: Story = {
  args: { $surface: undefined, $border: 'hairline', $borderSides: 'bottom' },
};
