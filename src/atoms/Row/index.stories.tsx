import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Caption, Label } from '~/atoms/Typography';
import { Row } from '.';

const meta = {
  component: Row,
  args: {
    $gap: 'base',
    $justify: 'between',
    $align: 'baseline',
    children: [
      <Label key="label" as="span">
        Head circumference
      </Label>,
      <Caption key="hint" as="span">
        Around the widest part
      </Caption>,
    ],
  },
  argTypes: {
    $justify: {
      control: 'select',
      options: [undefined, 'start', 'center', 'end', 'between'],
    },
  },
} satisfies Meta<typeof Row>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A label and its hint, pushed to either end: the field and section headers. */
export const LabelAndHint: Story = {};

/** Actions that wrap and keep to the right. */
export const WrappingActions: Story = {
  args: {
    $gap: 's',
    $justify: 'end',
    $wrap: true,
    children: ['Cancel', 'Copy link', 'Send'].map(action => (
      <button key={action} type="button">
        {action}
      </button>
    )),
  },
};
