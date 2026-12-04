'use client';

import styled from 'styled-components';
import { Small } from '~/atoms/Typography';

/** What the export holds, with the counts in full ink. */
export const Details = styled(Small)`
  flex: 1 1 auto;
  min-width: 0;

  & b {
    color: ${({ theme }) => theme.color('background', 'text')};
  }
`;
