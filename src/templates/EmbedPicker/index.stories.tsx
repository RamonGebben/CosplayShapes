import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';
import { EmbedPicker } from '.';

const meta = {
  component: EmbedPicker,
  args: {
    search: new URLSearchParams('mode=edit&theme=dark'),
    onOpen: fn(),
  },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof EmbedPicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Dark: Story = { parameters: { colorMode: 'dark' } };

/** Picking opens that shape's example, keeping the embed's own params. */
export const PicksAShape: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Cone' }));
    await expect(args.onOpen).toHaveBeenCalledWith(
      expect.stringMatching(/^\/embed\/cone\?v=1&.*&mode=edit&theme=dark$/),
    );
  },
};
