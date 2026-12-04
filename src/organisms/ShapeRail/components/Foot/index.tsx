'use client';

import styled from 'styled-components';
import { Caption } from '~/atoms/Typography';

/** The rail's sign-off at its foot; left off the phone strip. */
export const Foot = styled(Caption)`
  margin: auto ${({ theme }) => theme.spacing('xxs')} 0;

  & a {
    color: ${({ theme }) => theme.color('primary', 'text')};
    font-weight: ${({ theme }) => theme.fontWeight('bold')};
    text-decoration: underline;
    text-decoration-thickness: 1.5px;
    text-underline-offset: 3px;
  }

  @media (hover: hover) and (pointer: fine) {
    & a:hover {
      color: ${({ theme }) => theme.color('tertiary')};
    }
  }

  ${({ theme }) => theme.mq.lessThan('tabletLandscape')`
    display: none;
  `}
`;
