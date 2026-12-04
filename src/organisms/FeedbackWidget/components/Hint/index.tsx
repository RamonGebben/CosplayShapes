'use client';

import styled from 'styled-components';

export const Hint = styled.span`
  font-size: ${({ theme }) => theme.fontSize('xs')};
  font-weight: ${({ theme }) => theme.fontWeight('regular')};
  color: ${({ theme }) => theme.color('quaternary', 'emphasis')};
`;
