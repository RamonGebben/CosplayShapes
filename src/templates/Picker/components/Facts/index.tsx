'use client';

import styled from 'styled-components';
import { Stack } from '~/atoms/Stack';
import { toneColor } from '~/utils/textStyles';

/** What the generator offers, on square yellow bullets at the intro's foot. */
export const Facts = styled(Stack)`
  margin-top: auto;
  padding-top: ${({ theme }) => theme.spacing('l')};
  color: ${({ theme }) => toneColor(theme, 'muted')};

  & li::before {
    content: '';
    display: inline-block;
    width: 10px;
    height: 10px;
    margin-right: 10px;
    background: ${({ theme }) => theme.color('tertiary')};
  }
`;
