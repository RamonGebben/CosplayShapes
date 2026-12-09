import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Small } from '~/atoms/Typography';
import { TextLink } from '.';

const meta = {
  component: TextLink,
  args: { href: '/embed-a-pattern', children: 'How embedding works ↗' },
  decorators: [
    Story => (
      <Small>
        Readers see the 3D shape and the flat pattern. <Story />
      </Small>
    ),
  ],
} satisfies Meta<typeof TextLink>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
