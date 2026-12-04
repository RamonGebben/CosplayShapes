'use client';

import styled from 'styled-components';

/** The page's own column: its title, then the guide, running the full width. */
export const Main = styled.main`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing('m')};
  min-width: 0;
  padding: 56px 48px 64px;

  ${({ theme }) => theme.mq.lessThan('tabletLandscape')`
    padding: ${theme.spacing('l')} ${theme.spacing('base')} 48px;
  `}
`;
