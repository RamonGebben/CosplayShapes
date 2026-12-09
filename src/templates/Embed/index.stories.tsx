import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Embed } from '.';

const CONE =
  'v=1&unit=cm&circumference=32.0&height=15.0&ends=0&material=eva&thickness=6&seamAmount=1.0&compensate=1&seam=0&paper=a4';

const search = (extra = '') => new URLSearchParams(`${CONE}&${extra}`);

/** Frame sizes a host might give the iframe; the embed fills its frame. */
const FRAMES = {
  wide: {
    name: 'Blog post (640 × 400)',
    styles: { width: '640px', height: '400px' },
  },
  editor: {
    name: 'Canvas block (900 × 520)',
    styles: { width: '900px', height: '520px' },
  },
  compact: {
    name: 'Sidebar (480 × 560)',
    styles: { width: '480px', height: '560px' },
  },
  narrow: {
    name: 'Smallest (280 × 200)',
    styles: { width: '280px', height: '200px' },
  },
};

const meta = {
  component: Embed,
  args: { slug: 'cone', search: search() },
  parameters: {
    layout: 'fullscreen',
    viewport: { options: FRAMES },
  },
  globals: { viewport: { value: 'wide' } },
} satisfies Meta<typeof Embed>;

export default meta;

type Story = StoryObj<typeof meta>;

export const View: Story = {};

export const ViewDark: Story = { parameters: { colorMode: 'dark' } };

export const ViewNarrow: Story = { globals: { viewport: { value: 'narrow' } } };

export const ViewStacked: Story = { args: { search: search('layout=stack') } };

export const Edit: Story = {
  args: { search: search('mode=edit') },
  globals: { viewport: { value: 'editor' } },
};

export const EditDark: Story = {
  args: { search: search('mode=edit') },
  parameters: { colorMode: 'dark' },
  globals: { viewport: { value: 'editor' } },
};

export const EditCompact: Story = {
  args: { search: search('mode=edit') },
  globals: { viewport: { value: 'compact' } },
};

/** A link from a newer version of the site than this one. */
export const BadSettings: Story = {
  args: { search: new URLSearchParams(CONE.replace('v=1', 'v=9')) },
};

/** In edit mode broken settings show as the usual field errors. */
export const BadSettingsEdit: Story = {
  args: {
    search: new URLSearchParams(
      `${CONE.replace('height=15.0', 'height=0')}&mode=edit`,
    ),
  },
  globals: { viewport: { value: 'editor' } },
};
