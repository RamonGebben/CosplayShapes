import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { getMaterial } from '~/utils/materials';
import { buildPattern } from '~/utils/pattern';
import { ModelDialog } from '.';

const result = buildPattern('brilliant-cut', {
  dims: { sides: 8, width: 100, depth: 75, table: 55, height: 20, below: 35 },
  options: { double: true },
  material: getMaterial('eva'),
  thicknessMm: 4,
  seamMm: 0,
});

if (!result.ok) throw new Error(result.message);

const meta = {
  component: ModelDialog,
  args: {
    open: true,
    onClose: fn(),
    model: result.pattern.model,
    highlight: 'table',
    shapeName: 'Brilliant cut',
  },
} satisfies Meta<typeof ModelDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Opened from the model's corner: the shape as big as the screen allows. */
export const Open: Story = {
  play: async ({ canvasElement, args }) => {
    // A modal dialog sits in the top layer, outside the story's root.
    const page = within(canvasElement.ownerDocument.body);
    const dialog = await page.findByRole('dialog', {
      name: 'Brilliant cut, finished',
    });
    await expect(dialog).toBeVisible();
    await expect(
      within(dialog).getByRole('img', { name: /\+ and - to zoom/ }),
    ).toBeInTheDocument();
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Close' }),
    );
    await expect(args.onClose).toHaveBeenCalled();
  },
};
