'use client';

import styled from 'styled-components';
import { Stack } from '~/atoms/Stack';
import { above } from '~/utils/layoutStyles';

/**
 * A category's shapes. Folds away in the rail when closed; the phone strip
 * shows every shape, so there it never folds.
 */
export const RailList = styled(Stack)<{ $open: boolean }>`
  ${({ theme, $open }) => `${above(theme, 'tabletLandscape')} {
    margin-bottom: ${theme.spacing('xs')};
    ${$open ? '' : 'display: none;'}
  }`}
`;
