'use client';

import styled from 'styled-components';

/**
 * The page's h1: what the site is, in the words people search with. It sits
 * under the wordmark, which is the brand rather than the page's heading.
 */
export const Headline = styled.h1`
  max-width: 24ch;
  font-size: ${({ theme }) => theme.fontSize('m')};
  font-weight: ${({ theme }) => theme.fontWeight('bold')};
  line-height: 1.2;
  text-wrap: balance;
`;
