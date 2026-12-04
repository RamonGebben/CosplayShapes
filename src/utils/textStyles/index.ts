import type { SystemFontWeight, SystemSize } from '@pindakaasman/design-system';
import type { DefaultTheme } from 'styled-components';
import {
  MUTED_INK,
  blocksCss,
  rule,
  type Declarations,
  type Responsive,
} from '~/utils/layoutStyles';

/**
 * Every role text plays on the site. The table below is the one place their
 * look is decided; the Typography atoms only pick a row of it.
 */
export type TextVariant =
  | 'display'
  | 'heading'
  | 'lead'
  | 'body'
  | 'small'
  | 'caption'
  | 'label'
  | 'overline';

/**
 * `muted` is the quiet ink of hints and metadata. It follows the surface it
 * sits on (see `MUTED_INK`), so the same caption reads on paper and on the
 * ultramarine field.
 */
export type TextTone = 'inherit' | 'muted' | 'accent' | 'error';

export interface TextProps {
  $tone?: TextTone;
  /** Steps the role's size up or down; `display` uses it for its card sizes. */
  $size?: Responsive<SystemSize>;
  $weight?: SystemFontWeight;
  $align?: 'start' | 'center' | 'end';
  /** Caps the line length, in characters. */
  $measure?: number;
  /** Figures of equal width, so columns of numbers line up. */
  $numeric?: boolean;
}

interface VariantStyle {
  family?: 'base' | 'heading';
  size?: SystemSize;
  /**
   * A font weight token, or 900: the display face is Big Shoulders Black, and
   * the weight scale stops at bold.
   */
  weight?: SystemFontWeight | 900;
  /** A line-height token, or a plain ratio where none of them fits. */
  lineHeight?: 'tight' | 'base' | 'loose' | number;
  caps?: boolean;
  tracking?: string;
  wrap: 'balance' | 'pretty';
  tone?: TextTone;
}

export const TEXT_VARIANTS: Record<TextVariant, VariantStyle> = {
  /** The title-card voice: condensed heavy caps, set tight. */
  display: {
    family: 'heading',
    size: 'xl',
    weight: 900,
    lineHeight: 'tight',
    caps: true,
    tracking: '0.01em',
    wrap: 'balance',
  },
  /** Section titles in the same voice, a size down and set solid. */
  heading: {
    family: 'heading',
    size: 'm',
    weight: 900,
    lineHeight: 1,
    caps: true,
    tracking: '0.01em',
    wrap: 'balance',
  },
  /** An opening line, a step up from the copy it introduces. */
  lead: { size: 'm', lineHeight: 1.35, wrap: 'balance' },
  body: { size: 'base', wrap: 'pretty' },
  /** Form copy, readouts and side notes. */
  small: { size: 's', wrap: 'pretty' },
  /** Hints, statuses and metadata. */
  caption: { size: 'xs', tone: 'muted', wrap: 'pretty' },
  /** A field's name; takes the size of the text around it. */
  label: { weight: 'bold', wrap: 'pretty' },
  /** A small tracked-out caps tag above or beside what it names. */
  overline: {
    size: 'xxs',
    weight: 'bold',
    caps: true,
    tracking: '0.08em',
    wrap: 'balance',
  },
};

export const toneColor = (theme: DefaultTheme, tone: TextTone) => {
  switch (tone) {
    case 'muted':
      return `var(${MUTED_INK}, ${theme.color('quaternary', 'emphasis')})`;
    case 'accent':
      return theme.color('primary');
    case 'error':
      return theme.color('error');
    default:
      return 'inherit';
  }
};

const variantDeclarations = (
  theme: DefaultTheme,
  style: VariantStyle,
  props: TextProps,
): Declarations => {
  const weight = props.$weight ?? style.weight;
  const tone = props.$tone ?? style.tone;
  const lineHeight =
    typeof style.lineHeight === 'string'
      ? theme.lineHeight(style.lineHeight)
      : style.lineHeight;
  return {
    ...(style.family && { 'font-family': theme.fontFamily(style.family) }),
    ...(weight !== undefined && {
      'font-weight': String(
        typeof weight === 'number' ? weight : theme.fontWeight(weight),
      ),
    }),
    ...(lineHeight !== undefined && { 'line-height': String(lineHeight) }),
    ...(style.caps && { 'text-transform': 'uppercase' }),
    ...(style.tracking && { 'letter-spacing': style.tracking }),
    'text-wrap': style.wrap,
    ...(tone && tone !== 'inherit' && { color: toneColor(theme, tone) }),
    ...(props.$align && { 'text-align': props.$align }),
    ...(props.$measure && { 'max-width': `${props.$measure}ch` }),
    ...(props.$numeric && { 'font-variant-numeric': 'tabular-nums' }),
  };
};

/** The CSS for one role, with the props' overrides applied. */
export const textCss = (
  theme: DefaultTheme,
  variant: TextVariant,
  props: TextProps,
) => {
  const style = TEXT_VARIANTS[variant];
  const size = props.$size ?? style.size;
  return blocksCss(theme, [
    { declarations: variantDeclarations(theme, style, props) },
    ...rule(size, value => ({ 'font-size': theme.fontSize(value) })),
  ]);
};
