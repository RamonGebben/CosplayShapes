import type { SystemBreakpoint, SystemSize } from '@pindakaasman/design-system';
import type { DefaultTheme } from 'styled-components';

/** A step on the theme's spacing scale, or nothing at all. */
export type Space = SystemSize | 'none';

/**
 * One value everywhere, or a `base` value plus overrides per breakpoint,
 * mobile first: `base` is the phone, and a breakpoint key applies from wider
 * than that breakpoint up.
 *
 * `{ base: 'row', tabletLandscape: 'column' }` is a row on phones and tablets,
 * and a column once the screen is wider than tablet landscape.
 */
export type Responsive<T> =
  T | ({ base: T } & Partial<Record<SystemBreakpoint, T>>);

export type Declarations = Record<string, string>;

/** Declarations for everywhere (`above` unset) or above one breakpoint. */
export interface Block {
  above?: SystemBreakpoint;
  declarations: Declarations;
}

/**
 * Narrowest first, so a wider breakpoint's rule comes later in the sheet and
 * wins wherever both match.
 */
const BREAKPOINTS_NARROWEST_FIRST: ReadonlyArray<SystemBreakpoint> = [
  'mobile',
  'tablet',
  'tabletLandscape',
  'desktop',
];

const isPerBreakpoint = <T>(
  value: Responsive<T>,
): value is { base: T } & Partial<Record<SystemBreakpoint, T>> =>
  typeof value === 'object' && value !== null && 'base' in value;

/** A responsive value as its base and then each override, narrowest first. */
export const responsiveEntries = <T>(
  value: Responsive<T>,
): Array<{ above?: SystemBreakpoint; value: T }> => {
  if (!isPerBreakpoint(value)) return [{ value }];
  const overrides = BREAKPOINTS_NARROWEST_FIRST.flatMap(above => {
    const override = value[above];
    return override === undefined ? [] : [{ above, value: override }];
  });
  return [{ value: value.base }, ...overrides];
};

/** The blocks one prop contributes; nothing when the prop isn't set. */
export const rule = <T>(
  value: Responsive<T> | undefined,
  toDeclarations: (value: T) => Declarations,
): Array<Block> =>
  value === undefined
    ? []
    : responsiveEntries(value).map(({ above, value: entry }) => ({
        above,
        declarations: toDeclarations(entry),
      }));

/** Every prop's blocks as one block per breakpoint, base first, narrowest next. */
export const mergeBlocks = (blocks: ReadonlyArray<Block>): Array<Block> =>
  [undefined, ...BREAKPOINTS_NARROWEST_FIRST]
    .map(above => ({
      above,
      declarations: blocks
        .filter(block => block.above === above)
        .reduce<Declarations>(
          (merged, block) => ({ ...merged, ...block.declarations }),
          {},
        ),
    }))
    .filter(block => Object.keys(block.declarations).length > 0);

const declarationsCss = (declarations: Declarations) =>
  Object.entries(declarations)
    .map(([property, value]) => `${property}: ${value};`)
    .join(' ');

/**
 * The media query for wider than a breakpoint: the exact complement of
 * `theme.mq.lessThan` (`max-width`), so no width matches both. Written as
 * `not all and (max-width)` rather than the `width >` range syntax, which
 * Safari before 16.4 drops, leaving every override unapplied.
 */
export const above = (theme: DefaultTheme, breakpoint: SystemBreakpoint) =>
  `@media not all and (max-width: ${theme.bp(breakpoint)})`;

/** Blocks as CSS: the base declarations, then each breakpoint's query. */
export const blocksCss = (theme: DefaultTheme, blocks: ReadonlyArray<Block>) =>
  mergeBlocks(blocks)
    .map(({ above: breakpoint, declarations }) =>
      breakpoint === undefined
        ? declarationsCss(declarations)
        : `${above(theme, breakpoint)} { ${declarationsCss(declarations)} }`,
    )
    .join('\n');

export const space = (theme: DefaultTheme, value: Space) =>
  value === 'none' ? '0' : theme.spacing(value);

/* ------------------------------------------------------------------ Box */

/**
 * The grounds things sit on. Each sets its ink too, and the muted ink that
 * reads on it, so muted text on the ultramarine field needs no override.
 */
export type Surface =
  'page' | 'paper' | 'primary' | 'ink' | 'highlight' | 'error';

/** Ink rules the paper cards and bars; a hairline divides rows inside them. */
export type Border = 'ink' | 'hairline';

export type BorderSides = 'all' | 'top' | 'bottom' | 'block';

/** The custom property muted text reads, set by whatever surface it sits on. */
export const MUTED_INK = '--text-muted';

export interface BoxProps {
  $padding?: Responsive<Space>;
  $paddingX?: Responsive<Space>;
  $paddingY?: Responsive<Space>;
  $surface?: Surface;
  $border?: Border;
  /** Which edges the border runs along; all four by default. */
  $borderSides?: BorderSides;
}

const surfaceDeclarations = (
  theme: DefaultTheme,
  surface: Surface,
): Declarations => {
  switch (surface) {
    case 'page':
      return {
        background: theme.color('background'),
        color: theme.color('background', 'text'),
        [MUTED_INK]: theme.color('quaternary', 'emphasis'),
      };
    case 'paper':
      return {
        background: theme.color('background', 'emphasis'),
        color: theme.color('background', 'text'),
        [MUTED_INK]: theme.color('quaternary', 'emphasis'),
      };
    case 'primary':
      return {
        background: theme.color('primary'),
        color: theme.color('primary', 'text'),
        [MUTED_INK]: theme.color('primary', 'emphasis'),
      };
    case 'ink':
      return {
        background: theme.color('quaternary'),
        color: theme.color('quaternary', 'text'),
        [MUTED_INK]: theme.color('formBackground', 'emphasis'),
      };
    case 'highlight':
      return {
        background: theme.color('tertiary'),
        color: theme.color('tertiary', 'text'),
        [MUTED_INK]: theme.color('quaternary', 'emphasis'),
      };
    case 'error':
      return {
        background: theme.color('error', 'emphasis'),
        color: theme.color('error'),
        [MUTED_INK]: theme.color('error'),
      };
    default:
      return {};
  }
};

const BORDER_PROPERTIES: Record<BorderSides, ReadonlyArray<string>> = {
  all: ['border'],
  top: ['border-top'],
  bottom: ['border-bottom'],
  block: ['border-top', 'border-bottom'],
};

const borderDeclarations = (
  theme: DefaultTheme,
  border: Border,
  sides: BorderSides,
): Declarations => {
  const value =
    border === 'ink'
      ? `${theme.borderWidth('base')} solid ${theme.color('quaternary')}`
      : `${theme.borderWidth('s')} solid ${theme.color('formBackground', 'emphasis')}`;
  return Object.fromEntries(
    BORDER_PROPERTIES[sides].map(property => [property, value]),
  );
};

export const boxBlocks = (
  theme: DefaultTheme,
  props: BoxProps,
): Array<Block> => [
  ...rule(props.$padding, value => ({ padding: space(theme, value) })),
  ...rule(props.$paddingX, value => ({
    'padding-inline': space(theme, value),
  })),
  ...rule(props.$paddingY, value => ({ 'padding-block': space(theme, value) })),
  ...rule(props.$surface, value => surfaceDeclarations(theme, value)),
  ...rule(props.$border, value =>
    borderDeclarations(theme, value, props.$borderSides ?? 'all'),
  ),
];

/* ---------------------------------------------------------- Flex & grid */

export type Align = 'start' | 'center' | 'end' | 'baseline' | 'stretch';
export type Justify = 'start' | 'center' | 'end' | 'between';

const ALIGN: Record<Align, string> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  baseline: 'baseline',
  stretch: 'stretch',
};

const JUSTIFY: Record<Justify, string> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  between: 'space-between',
};

export interface GapProps {
  $gap?: Responsive<Space>;
  /** Overrides `$gap` between rows, e.g. a tight row gap on a wrapping row. */
  $rowGap?: Responsive<Space>;
  /** Overrides `$gap` between columns. */
  $columnGap?: Responsive<Space>;
}

export interface StackProps extends BoxProps, GapProps {
  $direction?: Responsive<'row' | 'column'>;
  $align?: Responsive<Align>;
  $justify?: Responsive<Justify>;
  $wrap?: boolean;
}

const gapBlocks = (theme: DefaultTheme, props: GapProps): Array<Block> => [
  ...rule(props.$gap, value => ({ gap: space(theme, value) })),
  ...rule(props.$rowGap, value => ({ 'row-gap': space(theme, value) })),
  ...rule(props.$columnGap, value => ({ 'column-gap': space(theme, value) })),
];

export const stackBlocks = (
  theme: DefaultTheme,
  props: StackProps,
): Array<Block> => [
  { declarations: { display: 'flex' } },
  ...rule(props.$direction ?? 'column', value => ({ 'flex-direction': value })),
  ...rule(props.$align, value => ({ 'align-items': ALIGN[value] })),
  ...rule(props.$justify, value => ({ 'justify-content': JUSTIFY[value] })),
  ...(props.$wrap ? [{ declarations: { 'flex-wrap': 'wrap' } }] : []),
  ...gapBlocks(theme, props),
  ...boxBlocks(theme, props),
];

export interface GridProps extends BoxProps, GapProps {
  /** A count of equal columns, or a full `grid-template-columns` value. */
  $columns?: Responsive<number | string>;
  /** As many columns as fit, none narrower than this. Wins over `$columns`. */
  $minItemWidth?: string;
  $align?: Responsive<Align>;
}

const columnsValue = (columns: number | string) =>
  typeof columns === 'number' ? `repeat(${columns}, minmax(0, 1fr))` : columns;

export const gridBlocks = (
  theme: DefaultTheme,
  props: GridProps,
): Array<Block> => [
  { declarations: { display: 'grid' } },
  ...(props.$minItemWidth
    ? [
        {
          declarations: {
            'grid-template-columns': `repeat(auto-fill, minmax(min(${props.$minItemWidth}, 100%), 1fr))`,
          },
        },
      ]
    : rule(props.$columns, value => ({
        'grid-template-columns': columnsValue(value),
      }))),
  ...rule(props.$align, value => ({ 'align-items': ALIGN[value] })),
  ...gapBlocks(theme, props),
  ...boxBlocks(theme, props),
];

/**
 * What every flex and grid primitive needs besides its props: lists laid out
 * with them drop their bullets, and `hidden` still hides them, which their own
 * `display` would otherwise override.
 */
export const LAYOUT_RESET =
  '&:is(ul, ol) { list-style: none; } &[hidden] { display: none; }';
