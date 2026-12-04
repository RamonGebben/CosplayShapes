'use client';

import styled from 'styled-components';

/** Links to other shapes, as a wrapping row. */
export const Related = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing('xs')};
  list-style: none;
`;
