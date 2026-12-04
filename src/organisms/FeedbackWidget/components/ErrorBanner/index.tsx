'use client';

import styled from 'styled-components';

export const ErrorBanner = styled.p`
  margin: 0;
  padding: 10px 12px;
  border: ${({ theme }) => theme.borderWidth('base')} solid
    ${({ theme }) => theme.color('error')};
  background: ${({ theme }) => theme.color('error', 'emphasis')};
  color: ${({ theme }) => theme.color('error')};
  font-size: ${({ theme }) => theme.fontSize('xs')};
  font-weight: ${({ theme }) => theme.fontWeight('bold')};
`;
