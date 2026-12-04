'use client';

import styled from 'styled-components';

export const Column = styled.form`
  grid-area: form;
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 22px;
  min-width: 0;
  padding: 28px;

  ${({ theme }) => theme.mq.lessThan('tabletLandscape')`
    padding: ${theme.spacing('l')} ${theme.spacing('base')};
  `}
`;
