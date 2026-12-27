import { afterEach, describe, expect, it, vi } from 'vitest';
import { initialState } from '~/utils/generatorState';
import { toSearch } from '~/utils/shareUrl';
import { track, trackDownload } from '.';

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

describe('trackDownload', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('adds the paper, material, unit and every setting from the state', () => {
    const umamiTrack = vi.fn();
    vi.stubGlobal('window', { umami: { track: umamiTrack } });
    const state = initialState('cylinder', {
      paper: 'a4',
      material: 'eva',
      unit: 'cm',
    });

    trackDownload(state, {
      shape: 'cylinder',
      format: 'pdf',
      page: '/cylinder',
      source: 'embed',
    });

    expect(umamiTrack).toHaveBeenCalledWith('pattern-download', {
      shape: 'cylinder',
      format: 'pdf',
      page: '/cylinder',
      source: 'embed',
      paper: 'a4',
      material: 'eva',
      unit: 'cm',
      settings: toSearch(state),
    });
  });
});
