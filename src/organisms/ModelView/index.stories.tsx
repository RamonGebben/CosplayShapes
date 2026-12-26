import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { getMaterial } from '~/utils/materials';
import { buildPattern } from '~/utils/pattern';
import { ModelView } from '.';

const result = buildPattern('truncated-cone', {
  dims: { top: 260, bottom: 320, height: 180 },
  options: {},
  material: getMaterial('eva'),
  thicknessMm: 6,
  seamMm: 0,
});

if (!result.ok) throw new Error(result.message);

const meta = {
  component: ModelView,
  args: {
    model: result.pattern.model,
    highlight: 'seam',
    label: 'Truncated cone',
    onUnavailable: () => undefined,
  },
  decorators: [
    Story => (
      <div style={{ width: 320, height: 380, background: '#1d2bd6' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ModelView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/**
 * Inside another site's page: a finger drag scrolls past it until a tap
 * wakes the model.
 */
export const TapToTurn: Story = { args: { tapToTurn: true } };

/** For a close look: wheel, pinch or + and - zoom, Shift-drag slides. */
export const Zoomable: Story = {
  args: { zoomable: true },
  play: async ({ canvasElement }) => {
    const model = canvasElement.querySelector('[aria-roledescription]');
    await expect(model?.getAttribute('aria-label')).toContain(
      '+ and - to zoom',
    );
  },
};
