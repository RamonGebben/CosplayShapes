import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Attribution } from '.';

const meta = {
  component: Attribution,
  args: {
    href: '/cone',
    children: (
      <>
        <b>
          Cosplay<span>Shapes</span>
        </b>
        <span>Open full pattern ↗</span>
      </>
    ),
  },
} satisfies Meta<typeof Attribution>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Dark: Story = { parameters: { colorMode: 'dark' } };
