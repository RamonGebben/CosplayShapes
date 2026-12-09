'use client';

import styled from 'styled-components';
import { Stack } from '~/atoms/Stack';

/**
 * One shape to start an embed from, rendered as a button: its icon over its
 * name. Layout comes from Stack's props; the ruled tile and its hover are
 * its own.
 */
export const Choice = styled(Stack)`
  width: 100%;
  min-height: 44px;
  border: ${({ theme }) => theme.borderWidth('base')} solid
    ${({ theme }) => theme.color('quaternary')};
  background: ${({ theme }) => theme.color('background', 'emphasis')};
  color: ${({ theme }) => theme.color('background', 'text')};
  cursor: pointer;

  & svg {
    color: ${({ theme }) => theme.color('primary')};
  }

  @media (hover: hover) and (pointer: fine) {
    &:hover {
      background: ${({ theme }) => theme.color('tertiary')};
      color: ${({ theme }) => theme.color('tertiary', 'text')};
    }

    &:hover svg {
      color: inherit;
    }
  }
`;
