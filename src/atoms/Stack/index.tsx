'use client';

import styled from 'styled-components';
import {
  LAYOUT_RESET,
  blocksCss,
  stackBlocks,
  type StackProps,
} from '~/utils/layoutStyles';

export type { StackProps } from '~/utils/layoutStyles';

/**
 * Things one under the other, a step of the spacing scale apart. Flips to a
 * row per breakpoint with `$direction`, as the shape rail does on phones.
 */
export const Stack = styled.div<StackProps>`
  ${({ theme, ...props }) => blocksCss(theme, stackBlocks(theme, props))}
  ${LAYOUT_RESET}
`;
