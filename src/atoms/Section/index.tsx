'use client';

import styled, { type DefaultTheme } from 'styled-components';
import {
  LAYOUT_RESET,
  blocksCss,
  stackBlocks,
  type Block,
  type StackProps,
} from '~/utils/layoutStyles';

/**
 * `page` is a page's own column, beside the rail or the intro; `panel` is the
 * tighter inset of the settings column and the guide under it.
 */
export type Inset = 'page' | 'panel';

export interface SectionProps extends StackProps {
  $inset?: Inset;
}

const insetBlocks = (theme: DefaultTheme, inset: Inset): Array<Block> =>
  inset === 'page'
    ? [
        {
          declarations: {
            padding: `${theme.spacing('l')} ${theme.spacing('base')} ${theme.spacing('xl')}`,
          },
        },
        {
          above: 'tabletLandscape',
          declarations: { padding: theme.spacing('l') },
        },
      ]
    : [
        {
          declarations: {
            padding: `${theme.spacing('l')} ${theme.spacing('base')}`,
          },
        },
        {
          above: 'tabletLandscape',
          declarations: { padding: theme.spacing('m') },
        },
      ];

/**
 * A column of content with the site's gutters, which narrow on phones. Its
 * children stack a medium step apart unless `$gap` says otherwise.
 */
export const Section = styled.section<SectionProps>`
  min-width: 0;
  ${({ theme, $inset = 'page', $gap = 'm', ...props }) =>
    blocksCss(theme, [
      // Padding props replace the inset outright; merged per breakpoint, the
      // inset's wider-screen padding would otherwise still override them.
      ...(props.$padding === undefined &&
      props.$paddingX === undefined &&
      props.$paddingY === undefined
        ? insetBlocks(theme, $inset)
        : []),
      ...stackBlocks(theme, { ...props, $gap }),
    ])}
  ${LAYOUT_RESET}
`;
