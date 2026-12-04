import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { SentPanel } from '.';

const meta = {
  component: SentPanel,
  args: {
    children: <p>Thanks — your feedback has been sent.</p>,
  },
} satisfies Meta<typeof SentPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
