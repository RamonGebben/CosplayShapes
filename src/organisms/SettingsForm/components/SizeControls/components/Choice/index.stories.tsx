import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { Choice } from '.';

const meta = {
  component: Choice,
  args: {
    choice: {
      key: 'seamAt',
      label: 'At the front',
      values: [
        { value: 'seam', label: 'Seam', hint: 'A seam runs down the middle.' },
        { value: 'gore', label: 'Gore', hint: 'A whole gore sits across it.' },
      ],
      example: 'seam',
    },
    value: 'seam',
    onChange: fn(),
  },
  decorators: [
    Story => (
      <div style={{ width: 300 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Choice>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Picking: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText('A seam runs down the middle.'),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Gore' }));
    await expect(args.onChange).toHaveBeenCalledWith('gore');
  },
};
