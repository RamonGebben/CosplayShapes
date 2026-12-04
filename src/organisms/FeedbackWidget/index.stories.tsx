import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { FeedbackWidget } from '.';

const meta = {
  component: FeedbackWidget,
  args: {
    open: false,
    onOpen: () => undefined,
    onClose: () => undefined,
    kind: 'bug',
    onKind: () => undefined,
    message: '',
    onMessage: () => undefined,
    replyTo: '',
    onReplyTo: () => undefined,
    website: '',
    onWebsite: () => undefined,
    status: 'idle',
    onSubmit: () => undefined,
    onReset: () => undefined,
  },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof FeedbackWidget>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const Open: Story = {
  args: {
    open: true,
    kind: 'correction',
    message: 'On the dome page, the gore count note could mention EVA foam.',
  },
};

export const Submitting: Story = {
  args: {
    open: true,
    kind: 'feature',
    message: 'Add a teardrop/scale shape for pauldrons.',
    status: 'submitting',
  },
};

export const ErrorState: Story = {
  args: {
    open: true,
    status: 'error',
    error: 'Please enter at least 5 characters.',
  },
};

export const SentState: Story = {
  args: {
    open: true,
    status: 'sent',
  },
};
