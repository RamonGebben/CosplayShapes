import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { generatorReducer, initialState } from '~/utils/generatorState';
import { getShape } from '~/utils/shapes';
import { SizeControls } from '.';

const dome = initialState('dome');

const meta = {
  component: SizeControls,
  args: {
    shape: getShape('dome'),
    state: dome,
    errors: {},
    dispatch: fn(),
    unitName: 'centimetres',
    onEdge: fn(),
  },
  decorators: [
    Story => (
      <div style={{ width: 300 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SizeControls>;

export default meta;

type Story = StoryObj<typeof meta>;

export const HeightFollowsTheBase: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByLabelText(/^Height/)).toBeNull();
    await userEvent.click(canvas.getByRole('checkbox'));
    await expect(args.dispatch).toHaveBeenCalledWith({
      type: 'option',
      key: 'setHeight',
      value: true,
    });
  },
};

export const HeightSet: Story = {
  args: {
    state: generatorReducer(dome, {
      type: 'option',
      key: 'setHeight',
      value: true,
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByLabelText(/^Height/)).toBeVisible();
    await expect(canvas.getByRole('group', { name: 'Shape' })).toBeVisible();
  },
};

export const NestedOptions: Story = {
  args: {
    shape: getShape('ellipsoid'),
    state: generatorReducer(initialState('ellipsoid'), {
      type: 'option',
      key: 'open',
      value: true,
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByLabelText(/^Cut height/)).toBeVisible();
    await expect(canvas.getByText('Close the ends')).toBeVisible();
  },
};
