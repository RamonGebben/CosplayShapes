'use client';

import styled from 'styled-components';
import { textCss, type TextProps } from '~/utils/textStyles';

export type { TextProps, TextTone, TextVariant } from '~/utils/textStyles';

/**
 * All text styling, one export per role, each from one row of
 * `TEXT_VARIANTS`. Each renders its natural element; `as` swaps the element
 * and keeps the look (a `Heading` as an `h3`, a `Label` as a `span`).
 * `$tone`, `$weight`, `$size`, `$align`, `$measure` and `$numeric` adjust it.
 */

/** The title card: shape names and page titles. `$size` l for pane titles. */
export const Display = styled.h1<TextProps>`
  ${({ theme, ...props }) => textCss(theme, 'display', props)}
`;

/** A section's title in the display voice: settings, guide, dialogs, tiles. */
export const Heading = styled.h2<TextProps>`
  ${({ theme, ...props }) => textCss(theme, 'heading', props)}
`;

/** An opening line, a step up from the copy it introduces. */
export const Lead = styled.p<TextProps>`
  ${({ theme, ...props }) => textCss(theme, 'lead', props)}
`;

export const Body = styled.p<TextProps>`
  ${({ theme, ...props }) => textCss(theme, 'body', props)}
`;

/** Form copy, readouts and side notes. */
export const Small = styled.p<TextProps>`
  ${({ theme, ...props }) => textCss(theme, 'small', props)}
`;

/** Hints, statuses and metadata, muted unless `$tone` says otherwise. */
export const Caption = styled.p<TextProps>`
  ${({ theme, ...props }) => textCss(theme, 'caption', props)}
`;

/** A field's name, bold at the size of the text around it. */
export const Label = styled.label<TextProps>`
  ${({ theme, ...props }) => textCss(theme, 'label', props)}
`;

/** A small tracked-out caps tag, like a tier's name in the rail. */
export const Overline = styled.p<TextProps>`
  ${({ theme, ...props }) => textCss(theme, 'overline', props)}
`;
