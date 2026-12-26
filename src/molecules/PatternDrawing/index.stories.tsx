import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, within } from 'storybook/test';
import { PAPERS, layoutPattern } from '~/utils/layout';
import { getMaterial } from '~/utils/materials';
import { buildPattern } from '~/utils/pattern';
import { PatternDrawing } from '.';

const result = buildPattern('truncated-cone', {
  dims: { top: 260, bottom: 320, height: 180 },
  options: {},
  material: getMaterial('eva'),
  thicknessMm: 6,
  seamMm: 0,
});

if (!result.ok) throw new Error(result.message);

const meta = {
  component: PatternDrawing,
  args: {
    layout: layoutPattern(result.pattern.pieces, PAPERS.a4),
    title: 'Flat pattern for a truncated cone',
    highlight: 'top',
    detailed: true,
    showPages: true,
    unit: 'cm',
    materialLabel: 'EVA 6 mm',
  },
  decorators: [
    Story => (
      <div style={{ width: 640, height: 420 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PatternDrawing>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Thumbnail: Story = { args: { detailed: false } };

export const WithEdgeMarkers: Story = {
  args: { showMarks: true, showPages: false },
  play: async ({ canvasElement }) => {
    // The cone's seam edges both carry join 1, numbered in a bubble.
    const marks = await within(canvasElement).findAllByText('1');
    await expect(marks.length).toBeGreaterThanOrEqual(2);
  },
};

export const MarkersOffByDefault: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByText('1')).toBeNull();
  },
};

const hat = buildPattern('hat-dome', {
  dims: {
    circumference: 1260,
    height: 140,
    gores: 8,
    head: 570,
    ease: 20,
    ringParts: 1,
    curlDepth: 40,
    bandDepth: 40,
  },
  options: { curl: true, band: true },
  material: getMaterial('fabric'),
  thicknessMm: 0,
  seamMm: 10,
});

if (!hat.ok) throw new Error(hat.message);

/** A piece with a hole: the paper stays open in the middle of the ring. */
export const RingWithHole: Story = {
  args: {
    layout: layoutPattern(hat.pattern.pieces, PAPERS.a4),
    title: 'Flat pattern for a hat dome',
    highlight: 'head',
    showPages: false,
    materialLabel: 'Fabric',
  },
  play: async ({ canvasElement }) => {
    // The ring's paper is one path drawn even-odd, so the hole stays open.
    const papers = canvasElement.querySelectorAll('path[fill-rule="evenodd"]');
    await expect(papers.length).toBe(hat.pattern.pieces.length);
    // Labels show once the view has fitted itself to the surface.
    await expect(
      await within(canvasElement).findByText(/B · Base ring/),
    ).toBeInTheDocument();
  },
};

const coneHat = buildPattern('cone-hat', {
  dims: {
    head: 570,
    ease: 20,
    height: 350,
    brimWidth: 120,
    droop: 15,
    brimParts: 2,
  },
  options: { tabs: true },
  material: getMaterial('paper'),
  thicknessMm: 0,
  seamMm: 0,
});

if (!coneHat.ok) throw new Error(coneHat.message);

/** A row of tabs round a curved edge, each folding on the curve itself. */
export const TabRowOnACurve: Story = {
  args: {
    layout: layoutPattern(coneHat.pattern.pieces, PAPERS.a4),
    title: 'Flat pattern for a cone hat',
    highlight: 'head',
    showPages: false,
    materialLabel: 'Card',
  },
  play: async ({ canvasElement }) => {
    await expect(
      await within(canvasElement).findByText(/A · Crown/),
    ).toBeInTheDocument();
    await expect(
      await within(canvasElement).findByText(/B · Brim part/),
    ).toBeInTheDocument();
  },
};

const gem = buildPattern('bipyramid', {
  dims: { sides: 8, width: 60, depth: 45, height: 20, below: 20 },
  options: { double: false },
  material: getMaterial('eva'),
  thicknessMm: 2,
  seamMm: 0,
});

if (!gem.ok) throw new Error(gem.message);

/** Foam facets with the edge markers on: each bevelled edge prints its angle. */
export const BevelAngles: Story = {
  args: {
    layout: layoutPattern(gem.pattern.pieces, PAPERS.a4),
    title: 'Flat pattern for a bipyramid gem',
    highlight: undefined,
    showMarks: true,
    showPages: false,
    materialLabel: 'EVA 2 mm',
  },
  play: async ({ canvasElement }) => {
    const angles = await within(canvasElement).findAllByText(/^\d+°$/);
    // Three on each facet piece; the straight-cut base has none.
    const facets = gem.pattern.pieces.filter(piece => piece.name !== 'Base');
    await expect(angles).toHaveLength(facets.length * 3);
  },
};

const die = buildPattern('polyhedron-die', {
  dims: { size: 150 },
  options: { numbers: true },
  choices: { faces: '12', measure: 'across' },
  material: getMaterial('paper'),
  thicknessMm: 0,
  seamMm: 0,
});

if (!die.ok) throw new Error(die.message);

/** A card net with face marks: each face of a D12 shows its number. */
export const FaceNumbers: Story = {
  args: {
    layout: layoutPattern(die.pattern.pieces, PAPERS.a4),
    title: 'Flat pattern for a numbered dodecahedron',
    highlight: undefined,
    showMarks: false,
    showPages: false,
    materialLabel: 'Card',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await Promise.all(
      Array.from({ length: 12 }, (_, index) =>
        expect(canvas.getByText(String(index + 1))).toBeInTheDocument(),
      ),
    );
  },
};
