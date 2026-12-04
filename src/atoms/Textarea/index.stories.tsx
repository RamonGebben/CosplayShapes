import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Textarea } from '.';

const meta = {
  component: Textarea,
  args: {
    'aria-label': 'Feedback message',
    placeholder: 'Tell us what happened or what could be better…',
  },
} satisfies Meta<typeof Textarea>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Invalid: Story = {
  args: { defaultValue: 'hi', 'aria-invalid': true },
};
