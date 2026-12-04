import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { getShape } from '~/utils/shapes';
import { Guide } from '.';

const meta = {
  component: Guide,
  args: {
    heading: 'Cone patterns for horns, spikes and hat tips',
    intro:
      '<p>A cone unrolls into a single fan-shaped piece with one seam.</p>\n',
    sections: [
      {
        heading: 'How to measure',
        html: '<ol>\n<li>Measure around the base.</li>\n<li>Measure the height straight up.</li>\n</ol>\n',
      },
    ],
    questions: [
      {
        question: 'How do I make a cone template?',
        html: '<p>Enter the base and the height.</p>\n',
        text: 'Enter the base and the height.',
      },
    ],
    related: [getShape('truncated-cone'), getShape('curved-horn')],
  },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Guide>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const InTheSettingsColumn: Story = { args: { fit: 'column' } };
