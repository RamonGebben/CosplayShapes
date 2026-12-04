'use client';

import styled from 'styled-components';

export const ContextNote = styled.p`
  margin: 0;
  font-size: ${({ theme }) => theme.fontSize('xs')};
  color: ${({ theme }) => theme.color('quaternary', 'emphasis')};
`;
