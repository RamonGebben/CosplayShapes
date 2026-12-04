import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Box } from '~/atoms/Box';
import { Stack } from '~/atoms/Stack';
import {
  Body,
  Caption,
  Display,
  Heading,
  Label,
  Lead,
  Overline,
  Small,
} from '.';

const meta = {
  component: Body,
  args: {
    children: 'Measure around the widest part of the head, above the ears.',
  },
  argTypes: {
    $tone: {
      control: 'select',
      options: ['inherit', 'muted', 'accent', 'error'],
    },
    $weight: {
      control: 'select',
      options: [undefined, 'regular', 'medium', 'semibold', 'bold'],
    },
    $align: {
      control: 'select',
      options: [undefined, 'start', 'center', 'end'],
    },
  },
} satisfies Meta<typeof Body>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Every role, top to bottom. */
export const Roles: Story = {
  render: () => (
    <Stack $gap="base">
      <Display>Truncated cone</Display>
      <Display as="h2" $size="l">
        Flat pattern
      </Display>
      <Heading>Measurements</Heading>
      <Lead $measure={34}>
        Free patterns for the shapes cosplay armour is built from.
      </Lead>
      <Body $measure={60}>
        Pick a shape, enter your measurements and print the pattern at 100%.
      </Body>
      <Small>Fits two A4 pages.</Small>
      <Caption>Around the widest part of the head.</Caption>
      <Label as="span">Head circumference</Label>
      <Overline>Basic shapes</Overline>
    </Stack>
  ),
};

/** Muted text follows its surface: the same caption on paper and on the field. */
export const MutedOnSurfaces: Story = {
  render: () => (
    <Stack $gap="s">
      <Box $padding="base" $surface="paper" $border="ink">
        <Caption>Muted on paper</Caption>
      </Box>
      <Box $padding="base" $surface="primary">
        <Caption>Muted on the ultramarine field</Caption>
      </Box>
      <Box $padding="base" $surface="ink">
        <Caption>Muted on ink</Caption>
      </Box>
    </Stack>
  ),
};
