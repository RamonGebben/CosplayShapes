import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { SegmentButton } from '~/atoms/SegmentButton';
import { KindGroup } from '.';

const meta = {
  component: KindGroup,
  args: {
    children: (
      <>
        <SegmentButton aria-pressed="true">Bug</SegmentButton>
        <SegmentButton aria-pressed="false">Correction</SegmentButton>
        <SegmentButton aria-pressed="false">Feature</SegmentButton>
        <SegmentButton aria-pressed="false">Other</SegmentButton>
      </>
    ),
    $columns: { base: 2, mobile: 4 },
    $surface: 'ink',
    $border: 'ink',
  },
} satisfies Meta<typeof KindGroup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
