import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ActionButton } from '~/atoms/ActionButton';
import { Actions } from '.';

const meta = {
  component: Actions,
  args: {
    children: (
      <>
        <ActionButton type="button" $variant="secondary">
          Cancel
        </ActionButton>
        <ActionButton type="submit" $variant="primary">
          Send feedback
        </ActionButton>
      </>
    ),
  },
} satisfies Meta<typeof Actions>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
