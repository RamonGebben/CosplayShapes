import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent, within } from 'storybook/test';
import { DieMeasureHelp } from '.';

const meta = {
  component: DieMeasureHelp,
  decorators: [
    Story => (
      <div style={{ width: 300, minHeight: 460 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DieMeasureHelp>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A D20: opens on a click to show the diagram and both ways to measure. */
export const D20: Story = {
  args: { faces: '20' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole('button', { name: 'How to measure' }),
    );
    await expect(
      canvas.getByRole('img', { name: /20-sided die standing on one face/ }),
    ).toBeVisible();
    await expect(canvas.getByText('Across', { selector: 'dt' })).toBeVisible();
    await expect(canvas.getByText('Edge', { selector: 'dt' })).toBeVisible();
  },
};

/** A D12 draws its own outline. */
export const D12: Story = {
  args: { faces: '12' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole('button', { name: 'How to measure' }),
    );
    await expect(
      canvas.getByRole('img', { name: /12-sided die standing on one face/ }),
    ).toBeVisible();
  },
};

/** A D10 stands on a kite, its long edge to the front. */
export const D10: Story = {
  args: { faces: '10' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole('button', { name: 'How to measure' }),
    );
    await expect(
      canvas.getByRole('img', { name: /10-sided die standing on one face/ }),
    ).toBeVisible();
  },
};
