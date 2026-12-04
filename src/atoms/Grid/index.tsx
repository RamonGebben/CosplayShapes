'use client';

import styled from 'styled-components';
import {
  LAYOUT_RESET,
  blocksCss,
  gridBlocks,
  type GridProps,
} from '~/utils/layoutStyles';

export type { GridProps } from '~/utils/layoutStyles';

/**
 * Things in columns: a set count, a template of its own, or as many as fit
 * with `$minItemWidth`. With no columns it's a single column with even gaps,
 * which is how most forms stack their fields.
 */
export const Grid = styled.div<GridProps>`
  ${({ theme, ...props }) => blocksCss(theme, gridBlocks(theme, props))}
  ${LAYOUT_RESET}
`;
