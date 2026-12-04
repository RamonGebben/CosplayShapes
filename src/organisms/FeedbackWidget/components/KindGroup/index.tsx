'use client';

import styled from 'styled-components';

/**
 * Type selector grid: 2×2 on narrow phones, 4 across on wider viewports, with
 * crisp 1.5px ink dividers formed by the gap over an ink background.
 */
export const KindGroup = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: ${({ theme }) => theme.borderWidth('base')};
  border: ${({ theme }) => theme.borderWidth('base')} solid
    ${({ theme }) => theme.color('quaternary')};
  background: ${({ theme }) => theme.color('quaternary')};

  @media (min-width: 480px) {
    grid-template-columns: repeat(4, 1fr);
  }
`;
