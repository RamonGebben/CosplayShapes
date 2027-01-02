import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  generatorReducer,
  initialState,
  type GeneratorAction,
  type GeneratorState,
} from '~/utils/generatorState';
import { downloadSettings, track, trackDownload } from '.';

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

describe('downloadSettings', () => {
  const changed = (action: GeneratorAction) =>
    generatorReducer(initialState('cylinder'), action);

  it('sends each setting as its own value, and no size', () => {
    expect(downloadSettings(initialState('cylinder'))).toEqual({
      paper: 'a4',
      material: 'eva',
      unit: 'cm',
      customSize: false,
      compensate: true,
      thicknessMm: 6,
      seam: false,
      seamMm: 0,
      'option.ends': false,
      'option.helmet': false,
    });
  });

  it('names the shape’s choices', () => {
    expect(downloadSettings(initialState('dome'))).toMatchObject({
      'choice.profile': expect.any(String),
    });
  });

  it('rounds thickness to the half millimetre and seams to the millimetre', () => {
    const state = [
      { type: 'thickness', value: '2.3' },
      { type: 'seam', value: true },
      { type: 'seamAmount', value: '0.84' },
    ].reduce<GeneratorState>(
      (current, action) => generatorReducer(current, action as GeneratorAction),
      initialState('cylinder'),
    );

    expect(downloadSettings(state)).toMatchObject({
      thicknessMm: 2.5,
      seam: true,
      seamMm: 8,
    });
  });

  it('says whether the sizes differ from the example', () => {
    expect(
      downloadSettings(initialState('cylinder', { unit: 'in' })).customSize,
    ).toBe(false);
    expect(
      downloadSettings(changed({ type: 'dim', key: 'height', value: '42' }))
        .customSize,
    ).toBe(true);
  });

  it('reads the example as the example however it was typed', () => {
    expect(
      downloadSettings(
        changed({ type: 'dim', key: 'circumference', value: '28' }),
      ).customSize,
    ).toBe(false);
    expect(
      downloadSettings(
        changed({ type: 'diameter', key: 'circumference', value: '8.91' }),
      ).customSize,
    ).toBe(false);
  });
});

describe('trackDownload', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends the download with the settings read off the state', () => {
    const umamiTrack = vi.fn();
    vi.stubGlobal('window', { umami: { track: umamiTrack } });
    const state = initialState('cylinder');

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
      ...downloadSettings(state),
    });
  });

  it('never throws into the download', () => {
    vi.stubGlobal('window', { umami: { track: vi.fn() } });

    expect(() =>
      trackDownload(
        { ...initialState('cylinder'), slug: 'no-such-shape' as 'cylinder' },
        {
          shape: 'cylinder',
          format: 'pdf',
          page: '/cylinder',
          source: 'embed',
        },
      ),
    ).not.toThrow();
  });
});
