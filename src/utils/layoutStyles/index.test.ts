import { describe, expect, it } from 'vitest';
import theme from '~/theme';
import {
  blocksCss,
  boxBlocks,
  gridBlocks,
  mergeBlocks,
  responsiveEntries,
  stackBlocks,
} from '.';

describe('responsiveEntries', () => {
  it('reads a plain value as one entry for everywhere', () => {
    expect(responsiveEntries('row')).toEqual([{ value: 'row' }]);
  });

  it('orders breakpoint overrides narrowest first, after the base', () => {
    expect(
      responsiveEntries({ base: 's', tabletLandscape: 'l', mobile: 'm' }),
    ).toEqual([
      { value: 's' },
      { above: 'mobile', value: 'm' },
      { above: 'tabletLandscape', value: 'l' },
    ]);
  });
});

describe('mergeBlocks', () => {
  it('folds every prop into one block per breakpoint, later props winning', () => {
    expect(
      mergeBlocks([
        { above: 'mobile', declarations: { gap: '1px' } },
        { declarations: { display: 'flex', gap: '2px' } },
        { declarations: { gap: '3px' } },
      ]),
    ).toEqual([
      { above: undefined, declarations: { display: 'flex', gap: '3px' } },
      { above: 'mobile', declarations: { gap: '1px' } },
    ]);
  });
});

describe('blocksCss', () => {
  it('starts a breakpoint just past where theme.mq.lessThan stops', () => {
    expect(
      blocksCss(theme, [
        { declarations: { display: 'contents' } },
        { above: 'tabletLandscape', declarations: { display: 'grid' } },
      ]),
    ).toBe(
      `display: contents;\n@media not all and (max-width: ${theme.bp('tabletLandscape')}) { display: grid; }`,
    );
  });
});

describe('layout props', () => {
  it('maps spacing steps onto theme variables, and none to 0', () => {
    expect(
      mergeBlocks(boxBlocks(theme, { $paddingX: 'base', $paddingY: 'none' })),
    ).toEqual([
      {
        above: undefined,
        declarations: {
          'padding-inline': theme.spacing('base'),
          'padding-block': '0',
        },
      },
    ]);
  });

  it('sets the muted ink a surface needs', () => {
    const [{ declarations }] = mergeBlocks(
      boxBlocks(theme, { $surface: 'primary' }),
    );
    expect(declarations['--text-muted']).toBe(
      theme.color('primary', 'emphasis'),
    );
  });

  it('runs a border along the chosen sides only', () => {
    const [{ declarations }] = mergeBlocks(
      boxBlocks(theme, { $border: 'ink', $borderSides: 'block' }),
    );
    expect(Object.keys(declarations)).toEqual(['border-top', 'border-bottom']);
  });

  it('stacks in a column unless told otherwise', () => {
    const [{ declarations }] = mergeBlocks(stackBlocks(theme, {}));
    expect(declarations['flex-direction']).toBe('column');
  });

  it('flips a stack per breakpoint', () => {
    expect(
      mergeBlocks(
        stackBlocks(theme, {
          $direction: { base: 'row', tabletLandscape: 'column' },
          $justify: 'between',
        }),
      ),
    ).toEqual([
      {
        above: undefined,
        declarations: {
          display: 'flex',
          'flex-direction': 'row',
          'justify-content': 'space-between',
        },
      },
      {
        above: 'tabletLandscape',
        declarations: { 'flex-direction': 'column' },
      },
    ]);
  });

  it('lets an auto-filling grid win over a column count', () => {
    const [{ declarations }] = mergeBlocks(
      gridBlocks(theme, { $columns: 3, $minItemWidth: '230px' }),
    );
    expect(declarations['grid-template-columns']).toBe(
      'repeat(auto-fill, minmax(min(230px, 100%), 1fr))',
    );
  });

  it('turns a column count into equal shrinkable tracks', () => {
    const [{ declarations }] = mergeBlocks(gridBlocks(theme, { $columns: 4 }));
    expect(declarations['grid-template-columns']).toBe(
      'repeat(4, minmax(0, 1fr))',
    );
  });
});
