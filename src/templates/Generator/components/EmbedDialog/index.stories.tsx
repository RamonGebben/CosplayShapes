import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';
import { EmbedDialog } from '.';

const meta = {
  component: EmbedDialog,
  args: {
    open: true,
    onClose: fn(),
    slug: 'cone',
    search:
      'v=1&unit=cm&circumference=32.0&height=15.0&ends=0&material=eva&thickness=6&seamAmount=1.0&compensate=1&seam=0&paper=a4',
    summary: 'Cone · 32 × 15 cm · EVA 6 mm',
  },
} satisfies Meta<typeof EmbedDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** The snippet follows the choices. */
export const ReadersCanResize: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Resize' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Dark' }));
    const code = canvas.getByLabelText<HTMLTextAreaElement>('Embed code');
    await expect(code.value).toContain('&amp;mode=edit&amp;theme=dark"');
  },
};
