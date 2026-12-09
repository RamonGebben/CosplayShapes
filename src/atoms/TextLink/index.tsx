'use client';

import Link from 'next/link';
import styled from 'styled-components';

/** A link inside running text, styled like the links in the guide's prose. */
export const TextLink = styled(Link)`
  color: ${({ theme }) => theme.color('primary')};
  font-weight: ${({ theme }) => theme.fontWeight('bold')};
  text-decoration: underline;
  text-decoration-thickness: 1.5px;
  text-underline-offset: 3px;

  @media (hover: hover) and (pointer: fine) {
    &:hover {
      color: ${({ theme }) => theme.color('background', 'text')};
    }
  }
`;
