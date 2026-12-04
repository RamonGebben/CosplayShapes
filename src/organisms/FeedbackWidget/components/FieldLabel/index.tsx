'use client';

import styled from 'styled-components';

export const FieldLabel = styled.label`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing('xs')};
  font-weight: ${({ theme }) => theme.fontWeight('bold')};
`;
