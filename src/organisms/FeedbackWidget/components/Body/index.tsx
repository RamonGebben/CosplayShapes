'use client';

import styled from 'styled-components';

export const Body = styled.form`
  display: grid;
  gap: ${({ theme }) => theme.spacing('base')};
  padding: 18px;
`;
