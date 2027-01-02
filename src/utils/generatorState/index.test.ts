import { describe, expect, it } from 'vitest';
import {
  generatorReducer,
  initialState,
  parsePreferences,
  toBuildInput,
} from '.';

describe('generatorReducer', () => {
  it('starts from the shape’s example measurements in cm', () => {
    const state = initialState('truncated-cone');
    expect(state.dims).toEqual({
      top: '26.0',
      bottom: '32.0',
      height: '18.0',
      head: '57.0',
      ease: '5.0',
    });
    expect(state.thickness).toBe('6');
  });

  it('converts typed values when the unit changes instead of resetting them', () => {
    const state = generatorReducer(initialState('cylinder'), {
      type: 'unit',
      unit: 'in',
    });
    expect(state.dims.circumference).toBe('11.02');
    expect(state.dims.height).toBe('2.36');
    const back = generatorReducer(state, { type: 'unit', unit: 'cm' });
    expect(back.dims.circumference).toBe('28.0');
  });

  it('keeps half-typed text through a unit switch', () => {
    const typed = generatorReducer(initialState('cylinder'), {
      type: 'dim',
      key: 'height',
      value: 'abc',
    });
    const state = generatorReducer(typed, { type: 'unit', unit: 'in' });
    expect(state.dims.height).toBe('abc');
  });

  it('starts each round edge with its diameter worked out', () => {
    const state = initialState('truncated-cone');
    expect(state.diameters).toEqual({ top: '8.28', bottom: '10.19' });
  });

  it('starts a revealed field, and its diameter, from what it followed', () => {
    const typed = generatorReducer(initialState('bowed-cylinder'), {
      type: 'dim',
      key: 'top',
      value: '31.4',
    });
    const state = generatorReducer(typed, {
      type: 'option',
      key: 'setBottom',
      value: true,
    });
    expect(state.dims.bottom).toBe('31.4');
    expect(state.diameters.bottom).toBe('9.99');
  });

  it('fills in the diameter as the circumference is typed', () => {
    const state = generatorReducer(initialState('cylinder'), {
      type: 'dim',
      key: 'circumference',
      value: '31.4',
    });
    expect(state.diameters.circumference).toBe('9.99');
  });

  it('fills in the circumference as the diameter is typed', () => {
    const state = generatorReducer(initialState('cylinder'), {
      type: 'diameter',
      key: 'circumference',
      value: '10',
    });
    expect(state.dims.circumference).toBe('31.4');
  });

  it('blanks the other of a pair while the typed one isn’t a number', () => {
    const state = generatorReducer(initialState('cylinder'), {
      type: 'diameter',
      key: 'circumference',
      value: '',
    });
    expect(state.dims.circumference).toBe('');
  });

  it('converts both of a pair when the unit changes', () => {
    const state = generatorReducer(initialState('cylinder'), {
      type: 'unit',
      unit: 'in',
    });
    expect(state.dims.circumference).toBe('11.02');
    expect(state.diameters.circumference).toBe('3.508');
  });

  it('applies a material’s usual thickness and seam settings', () => {
    const state = generatorReducer(initialState('dome'), {
      type: 'material',
      material: 'fabric',
    });
    expect(state).toMatchObject({
      thickness: '0',
      compensate: false,
      seam: true,
      seamAmount: '1.0',
    });
  });
});

describe('toBuildInput', () => {
  it('reads lengths as mm and counts as they are', () => {
    const { input, errors } = toBuildInput(initialState('dome'));
    expect(errors).toEqual({});
    // Until the maker sets it, a dome's height follows its base.
    expect(input.dims).toEqual({
      circumference: 600,
      height: 600 / (2 * Math.PI),
      gores: 8,
    });
    expect(input.thicknessMm).toBe(6);
  });

  it('builds from the diameter when that was typed last', () => {
    const state = generatorReducer(initialState('cylinder'), {
      type: 'diameter',
      key: 'circumference',
      value: '10',
    });
    const { input } = toBuildInput(state);
    expect(input.dims.circumference).toBeCloseTo(100 * Math.PI, 6);
    expect(input.dims.height).toBe(60);
  });

  it('reports a pair’s error once, for whichever was typed', () => {
    const state = generatorReducer(initialState('cylinder'), {
      type: 'diameter',
      key: 'circumference',
      value: 'x',
    });
    expect(toBuildInput(state).errors).toEqual({
      circumference: 'Enter a number.',
    });
  });

  it('reports every field it can’t read', () => {
    const state = generatorReducer(
      generatorReducer(initialState('cone'), {
        type: 'dim',
        key: 'height',
        value: '',
      }),
      { type: 'thickness', value: '12' },
    );
    expect(Object.keys(toBuildInput(state).errors).sort()).toEqual([
      'height',
      'thickness',
    ]);
  });

  it('leaves out the fields of an option whose own option is off', () => {
    const helmet = [
      { type: 'option', key: 'ends', value: true },
      { type: 'option', key: 'helmet', value: true },
      { type: 'dim', key: 'head', value: '' },
      { type: 'option', key: 'ends', value: false },
    ] as const;
    const state = helmet.reduce(generatorReducer, initialState('cylinder'));
    const { input, errors } = toBuildInput(state);
    expect(errors).toEqual({});
    expect(input.options.helmet).toBe(false);
  });

  it('ignores thickness when compensation is off', () => {
    const state = generatorReducer(initialState('cone'), {
      type: 'compensate',
      value: false,
    });
    expect(toBuildInput(state).input.thicknessMm).toBe(0);
  });
});

describe('parsePreferences', () => {
  it('keeps a known unit, material and paper', () => {
    expect(
      parsePreferences({ unit: 'in', material: 'fabric', paper: 'letter' }),
    ).toEqual({ unit: 'in', material: 'fabric', paper: 'letter' });
  });

  it('leaves out anything stale or unknown', () => {
    expect(
      parsePreferences({ unit: 'furlong', material: 7, paper: undefined }),
    ).toEqual({ unit: undefined, material: undefined, paper: undefined });
  });
});

describe('preferences', () => {
  it('starts over from the example in the remembered preferences', () => {
    const edited = generatorReducer(initialState('cone'), {
      type: 'dim',
      key: 'height',
      value: '99',
    });
    expect(
      generatorReducer(edited, {
        type: 'preferences',
        preferences: { unit: 'in' },
      }),
    ).toEqual(initialState('cone', { unit: 'in' }));
  });
});
