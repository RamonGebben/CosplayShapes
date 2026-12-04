'use client';

import styled from 'styled-components';

export const SentPanel = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.spacing('base')};
  padding: 18px;

  & p {
    margin: 0;
  }
`;
