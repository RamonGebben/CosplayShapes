import { describe, expect, it } from 'vitest';
import {
  generatorReducer,
  initialState,
  toBuildInput,
  type GeneratorAction,
} from '~/utils/generatorState';
import { SHAPES, isRoundField } from '~/utils/shapes';
import {
  hasSettings,
  isReadableVersion,
  shareUrl,
  stateFromSearch,
  toSearch,
  withoutSizes,
} from '.';

const parse = (query: string) =>
  Object.fromEntries(new URLSearchParams(query).entries());

const roundTrip = (state: ReturnType<typeof initialState>) =>
  stateFromSearch(state.slug, new URLSearchParams(toSearch(state)));

describe('toSearch', () => {
  it('writes every setting as typed, in the maker’s unit', () => {
    expect(parse(toSearch(initialState('cylinder', { unit: 'in' })))).toEqual({
      v: '1',
      unit: 'in',
      circumference: '11.02',
      height: '2.36',
      ends: '0',
      material: 'eva',
      thickness: '6',
      compensate: '1',
      seam: '0',
      seamAmount: '0.39',
      paper: 'a4',
    });
  });

  it('keeps a round field as the diameter when that is what was typed', () => {
    const state = generatorReducer(initialState('cylinder'), {
      type: 'diameter',
      key: 'circumference',
      value: '10',
    });
    const query = parse(toSearch(state));
    expect(query.circumference_d).toBe('10');
    expect(query).not.toHaveProperty('circumference');
  });
});

describe('stateFromSearch', () => {
  it('starts from the example when the query is empty', () => {
    expect(stateFromSearch('cone', new URLSearchParams())).toEqual(
      initialState('cone'),
    );
  });

  it.each(SHAPES.map(shape => shape.slug))(
    'builds the same %s pattern from the link as from the page',
    slug => {
      const edited = [
        { type: 'unit', unit: 'in' },
        { type: 'material', material: 'fabric' },
        { type: 'seamAmount', value: '0.5' },
        { type: 'paper', paper: 'letter' },
      ] as const;
      const state = edited.reduce(generatorReducer, initialState(slug));
      const back = roundTrip(state);
      expect(back.dims).toEqual(state.dims);
      expect(toBuildInput(back)).toEqual(toBuildInput(state));
    },
  );

  it('rebuilds a round field’s pair from the diameter and remembers it', () => {
    const state = generatorReducer(initialState('cylinder'), {
      type: 'diameter',
      key: 'circumference',
      value: '10',
    });
    const back = roundTrip(state);
    expect(back.diameters.circumference).toBe('10');
    expect(back.dims.circumference).toBe('31.4');
    expect(back.measuredBy.circumference).toBe('diameter');
  });

  it('keeps unreadable values as text so the form shows their errors', () => {
    const state = stateFromSearch(
      'cylinder',
      new URLSearchParams({ height: 'abc', thickness: '99' }),
    );
    expect(state.dims.height).toBe('abc');
    expect(state.thickness).toBe('99');
  });

  it('ignores an unknown unit, material, paper or flag', () => {
    const state = stateFromSearch(
      'cylinder',
      new URLSearchParams({
        unit: 'furlong',
        material: 'steel',
        paper: 'b5',
        ends: 'yes',
      }),
    );
    expect(state).toEqual(initialState('cylinder'));
  });
});

describe('dome links from before the height could follow the base', () => {
  const old = new URLSearchParams(
    'v=1&unit=cm&circumference=60&height=4&gores=8&material=eva&thickness=6&compensate=1&seam=0&seamAmount=1&paper=a4',
  );

  it('keep their own height, as a slice of a ball', () => {
    const state = stateFromSearch('dome', old);
    expect(state.options.setHeight).toBe(true);
    expect(state.dims.height).toBe('4');
    const { input } = toBuildInput(state);
    expect(input.dims.height).toBeCloseTo(40, 9);
    expect(input.choices).toEqual({ profile: 'slice' });
  });

  it('open an old oval dome link stretched, as the redirect asks', () => {
    const redirected = new URLSearchParams(old);
    redirected.set('profile', 'stretch');
    const { input } = toBuildInput(stateFromSearch('dome', redirected));
    expect(input.choices).toEqual({ profile: 'stretch' });
    expect(input.dims.height).toBeCloseTo(40, 9);
  });

  it('start a clean dome as half a ball that follows the base', () => {
    const { input } = toBuildInput(initialState('dome'));
    expect(input.dims.height).toBeCloseTo(600 / (2 * Math.PI), 9);
  });

  it('start the height where the dome was when the maker sets it', () => {
    const wider = generatorReducer(initialState('dome'), {
      type: 'dim',
      key: 'circumference',
      value: '80',
    });
    const set = generatorReducer(wider, {
      type: 'option',
      key: 'setHeight',
      value: true,
    });
    expect(set.dims.height).toBe('12.7');
  });
});

describe('fields an option reveals', () => {
  it('keep what was typed when the option goes off and on again', () => {
    const toggle = (value: boolean) =>
      ({ type: 'option', key: 'setHeight', value }) as const;
    const state = [
      toggle(true),
      { type: 'dim', key: 'height', value: '12' } as const,
      toggle(false),
      toggle(true),
    ].reduce(generatorReducer, initialState('dome'));
    expect(state.dims.height).toBe('12');
  });

  it('follow the link’s own measurements when the link leaves them out', () => {
    const state = stateFromSearch(
      'dome',
      new URLSearchParams('v=1&unit=cm&circumference=100&setHeight=1'),
    );
    expect(state.dims.height).toBe('15.9');
  });

  it('are off, and written off, while the option above them is', () => {
    const state = [
      { type: 'option', key: 'open', value: true },
      { type: 'option', key: 'ends', value: true },
      { type: 'option', key: 'open', value: false },
    ]
      .map(action => action as GeneratorAction)
      .reduce(generatorReducer, initialState('ellipsoid'));
    expect(toBuildInput(state).input.options).toEqual({
      open: false,
      ends: false,
    });
    expect(parse(toSearch(state)).ends).toBe('0');
  });
});

describe('shareUrl', () => {
  it('uses the given origin instead of the live site', () => {
    expect(shareUrl(initialState('dome'), 'http://localhost:3000')).toMatch(
      /^http:\/\/localhost:3000\/dome\?v=1&/,
    );
  });

  it('points at the shape page with the full query', () => {
    expect(shareUrl(initialState('dome'))).toMatch(
      /^https:\/\/cosplayshapes\.com\/dome\?v=1&unit=cm&/,
    );
  });
});

describe('hasSettings', () => {
  it('is true for a link the site wrote', () => {
    expect(hasSettings(new URLSearchParams({ v: '1', unit: 'in' }))).toBe(true);
  });

  it('is false for a clean or tracking-only query', () => {
    expect(hasSettings(new URLSearchParams())).toBe(false);
    expect(hasSettings(new URLSearchParams({ utm_source: 'pin' }))).toBe(false);
  });
});

describe('query keys', () => {
  it.each(SHAPES.map(shape => [shape.slug, shape] as const))(
    'never collide on the %s page',
    (slug, shape) => {
      // Every round field given across, so the diameter keys are written too.
      const across = shape.fields
        .filter(isRoundField)
        .reduce(
          (state, { key }) =>
            generatorReducer(state, { type: 'diameter', key, value: '10' }),
          initialState(slug),
        );
      [initialState(slug), across].forEach(state => {
        const keys = [...new URLSearchParams(toSearch(state)).keys()];
        expect(new Set(keys).size).toBe(keys.length);
      });
    },
  );
});

/**
 * Links already out in the world: printed on PDFs as QR codes, pasted into
 * blogs as embeds, stored in cosplan blocks. Each must keep building the same
 * pattern. If one of these fails, a key changed meaning: bump `v` and migrate
 * in `stateFromSearch` instead of editing the expectation.
 */
describe('frozen v=1 links', () => {
  it.each([
    [
      'cone',
      'v=1&unit=cm&circumference=22.0&height=15.0&ends=0&material=eva&thickness=6&seamAmount=1.0&compensate=1&seam=0&paper=a4',
      { circumference: 220, height: 150 },
    ],
    [
      'cylinder',
      'v=1&unit=in&circumference_d=4&height=2.36&ends=0&material=fabric&thickness=0&seamAmount=0.39&compensate=0&seam=1&paper=letter',
      { circumference: 4 * 25.4 * Math.PI, height: 2.36 * 25.4 },
    ],
    [
      'dome',
      'v=1&unit=cm&circumference=60.0&gores=8&height=9.5&setHeight=1&profile=stretch&material=eva&thickness=6&seamAmount=1.0&compensate=1&seam=0&paper=a4',
      { circumference: 600, gores: 8, height: 95 },
    ],
  ] as const)('%s still reads as it was written', (slug, query, dims) => {
    const state = stateFromSearch(slug, new URLSearchParams(query));
    expect(toSearch(state)).toBe(query);
    const { input, errors } = toBuildInput(state);
    expect(errors).toEqual({});
    Object.entries(dims).forEach(([key, mm]) =>
      expect(input.dims[key]).toBeCloseTo(mm, 6),
    );
  });
});

describe('isReadableVersion', () => {
  it('reads no settings, and settings in the current version', () => {
    expect(isReadableVersion(new URLSearchParams(''))).toBe(true);
    expect(isReadableVersion(new URLSearchParams('utm_source=x'))).toBe(true);
    expect(isReadableVersion(new URLSearchParams('v=1&unit=cm'))).toBe(true);
  });

  it('refuses a version it doesn’t know', () => {
    expect(isReadableVersion(new URLSearchParams('v=2&unit=cm'))).toBe(false);
  });
});

describe('withoutSizes', () => {
  const resized = (action: GeneratorAction) =>
    generatorReducer(initialState('cylinder'), action);

  it('leaves out every size, as typed or given across', () => {
    const across = resized({
      type: 'diameter',
      key: 'circumference',
      value: '9',
    });
    const keys = Object.keys(parse(withoutSizes(across).settings));

    expect(keys).not.toContain('circumference');
    expect(keys).not.toContain('circumference_d');
    expect(keys).not.toContain('height');
  });

  it('keeps the settings that are not sizes', () => {
    const query = parse(withoutSizes(initialState('cylinder')).settings);

    expect(query).toMatchObject({ v: '1', unit: 'cm', ends: '0', paper: 'a4' });
    expect(query.material).toBe('eva');
  });

  it('says whether the sizes differ from the example', () => {
    expect(withoutSizes(initialState('cylinder')).customSize).toBe(false);
    expect(
      withoutSizes(initialState('cylinder', { unit: 'in' })).customSize,
    ).toBe(false);
    expect(
      withoutSizes(resized({ type: 'dim', key: 'height', value: '42' }))
        .customSize,
    ).toBe(true);
  });
});
