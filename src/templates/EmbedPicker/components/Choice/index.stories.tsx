import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ShapeIcon } from '~/atoms/ShapeIcon';
import { Choice } from '.';

const meta = {
  component: Choice,
  args: {
    as: 'button',
    $align: 'center',
    $gap: 'xs',
    $padding: 's',
    children: (
      <>
        <ShapeIcon slug="cone" size={36} />
        Cone
      </>
    ),
  },
} satisfies Meta<typeof Choice>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
