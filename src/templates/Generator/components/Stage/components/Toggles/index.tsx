'use client';

import styled from 'styled-components';

/** The stage's view switches, side by side. */
export const Toggles = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px ${({ theme }) => theme.spacing('base')};
`;
