import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Body, Display } from '~/atoms/Typography';
import { Section } from '.';

const meta = {
  component: Section,
  args: {
    $inset: 'page',
    children: [
      <Display key="title">Truncated cone</Display>,
      <Body key="copy" $measure={60}>
        A cone with its tip cut off: for gauntlets, bracers and boot covers.
      </Body>,
    ],
  },
  argTypes: { $inset: { control: 'select', options: ['page', 'panel'] } },
} satisfies Meta<typeof Section>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Page: Story = {};

export const Panel: Story = { args: { $inset: 'panel', $gap: 'base' } };
