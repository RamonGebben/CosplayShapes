'use client';

import styled from 'styled-components';

export const Foot = styled.p`
  margin: auto 4px 0;
  font-size: ${({ theme }) => theme.fontSize('xs')};
  color: ${({ theme }) => theme.color('primary', 'emphasis')};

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
