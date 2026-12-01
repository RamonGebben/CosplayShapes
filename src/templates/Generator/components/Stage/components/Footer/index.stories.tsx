import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Footer } from '.';

const meta = {
  component: Footer,
  args: { children: 'Line key, then the view toggles' },
  decorators: [
    Story => (
      <div style={{ position: 'relative', width: 640, height: 120 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Footer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
