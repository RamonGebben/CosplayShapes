'use client';

import Link from 'next/link';
import styled from 'styled-components';

export const RelatedLink = styled(Link)`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing('s')};
  padding: ${({ theme }) => theme.spacing('s')}
    ${({ theme }) => theme.spacing('base')};
  border: ${({ theme }) => theme.borderWidth('base')} solid
    ${({ theme }) => theme.color('background', 'text')};
  background: ${({ theme }) => theme.color('background', 'emphasis')};
  font-weight: ${({ theme }) => theme.fontWeight('bold')};
  transition: background-color 0.15s ease-out;

  @media (hover: hover) and (pointer: fine) {
    &:hover {
      background: ${({ theme }) => theme.color('primary')};
      color: ${({ theme }) => theme.color('primary', 'text')};
    }
  }
`;
