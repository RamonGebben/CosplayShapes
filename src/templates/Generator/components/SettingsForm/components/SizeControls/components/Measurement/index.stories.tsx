import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { initialState } from '~/utils/generatorState';
import { Measurement } from '.';

const meta = {
  component: Measurement,
  args: {
    field: {
      kind: 'length',
      key: 'width',
      label: 'Width',
      example: 150,
      edge: 'width',
      hint: 'Side to side, across the widest part.',
    },
    state: initialState('ellipsoid'),
    errors: {},
    dispatch: fn(),
    unitName: 'centimetres',
    onFocus: fn(),
  },
  decorators: [
    Story => (
      <div style={{ width: 300 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Measurement>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Length: Story = {
  play: async ({ args, canvasElement }) => {
    const input = within(canvasElement).getByLabelText(/^Width/);
    await userEvent.type(input, '5');
    await expect(args.onFocus).toHaveBeenCalled();
    await expect(args.dispatch).toHaveBeenCalledWith({
      type: 'dim',
      key: 'width',
      value: '15.05',
    });
  },
};

export const WithAnError: Story = {
  args: { errors: { width: 'Enter a length greater than 0.' } },
};
