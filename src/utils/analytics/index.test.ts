import { afterEach, describe, expect, it, vi } from 'vitest';
import { track } from '.';

const shareEvent = {
  shape: 'cylinder',
  page: '/cylinder',
  method: 'clipboard',
} as const;

describe('track', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends the event and its data to Umami', () => {
    const umamiTrack = vi.fn();
    vi.stubGlobal('window', { umami: { track: umamiTrack } });

    track('pattern-share', shareEvent);

    expect(umamiTrack).toHaveBeenCalledWith('pattern-share', shareEvent);
  });

  it('does nothing when Umami has not loaded', () => {
    vi.stubGlobal('window', {});

    expect(() => track('pattern-share', shareEvent)).not.toThrow();
  });

  it('does nothing on the server', () => {
    expect(() => track('pattern-share', shareEvent)).not.toThrow();
  });

  it('swallows an error from Umami', () => {
    vi.stubGlobal('window', {
      umami: {
        track: () => {
          throw new Error('blocked');
        },
      },
    });

    expect(() => track('pattern-share', shareEvent)).not.toThrow();
  });
});
