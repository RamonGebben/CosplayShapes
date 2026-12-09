import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Summary } from '.';

const meta = {
  component: Summary,
  args: { children: 'Cone · 32 × 15 cm · EVA 6 mm' },
  decorators: [
    Story => (
      <div style={{ display: 'flex', width: 160 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Summary>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Cut short with an ellipsis rather than wrapped. */
export const Truncated: Story = {};
