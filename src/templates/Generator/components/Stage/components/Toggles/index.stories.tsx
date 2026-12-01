import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';
import { ToggleField } from '~/molecules/ToggleField';
import { Toggles } from '.';

const meta = {
  component: Toggles,
  args: {
    children: (
      <>
        <ToggleField label="Show page edges" checked onChange={fn()} />
        <ToggleField
          label="Show edge markers"
          checked={false}
          onChange={fn()}
        />
      </>
    ),
  },
} satisfies Meta<typeof Toggles>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
