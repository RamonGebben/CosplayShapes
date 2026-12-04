'use client';

import styled from 'styled-components';
import {
  LAYOUT_RESET,
  blocksCss,
  stackBlocks,
  type StackProps,
} from '~/utils/layoutStyles';

/**
 * Things side by side, centred on one line unless told otherwise: toolbars,
 * label-and-hint pairs, an icon beside its text. `$wrap` lets them flow on.
 */
export const Row = styled.div<StackProps>`
  ${({ theme, $direction = 'row', $align = 'center', ...props }) =>
    blocksCss(theme, stackBlocks(theme, { ...props, $direction, $align }))}
  ${LAYOUT_RESET}
`;
