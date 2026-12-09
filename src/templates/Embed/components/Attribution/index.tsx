'use client';

import styled from 'styled-components';

/**
 * The mark and the way back to the full generator. Always shown: hosts may
 * not hide it.
 */
export const Attribution = styled.a`
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: ${({ theme }) => theme.spacing('s')};
  min-height: 32px;
  font-size: ${({ theme }) => theme.fontSize('xs')};
  font-weight: ${({ theme }) => theme.fontWeight('bold')};

  & > b {
    padding: 3px 6px;
    background: ${({ theme }) => theme.color('primary')};
    color: ${({ theme }) => theme.color('primary', 'text')};
    font-family: ${({ theme }) => theme.fontFamily('heading')};
    font-size: ${({ theme }) => theme.fontSize('base')};
    font-weight: 900;
    line-height: 1;
    text-transform: uppercase;
  }

  & > b > span {
    color: ${({ theme }) => theme.color('tertiary')};
  }

  & > span {
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  @media (pointer: coarse) {
    min-height: 44px;
  }

  @media (hover: hover) and (pointer: fine) {
    &:hover > span {
      text-decoration-thickness: 2px;
    }
  }
`;
