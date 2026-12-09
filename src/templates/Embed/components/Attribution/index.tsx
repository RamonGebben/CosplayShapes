'use client';

import styled from 'styled-components';
import { Row } from '~/atoms/Row';

/**
 * The mark and the way back to the full generator, rendered as a link.
 * Always shown: hosts may not hide it. Layout and type come from props; the
 * mark and the underline are its own.
 */
export const Attribution = styled(Row)`
  flex: none;
  min-height: 32px;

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
