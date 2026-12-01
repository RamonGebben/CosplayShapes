'use client';

import styled from 'styled-components';

/** The bottom of the flat pattern side: the line key, then the view toggles. */
export const Footer = styled.div`
  position: absolute;
  right: 40px;
  bottom: 20px;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 12px;
  max-width: 54%;

  ${({ theme }) => theme.mq.lessThan('tabletLandscape')`
    right: ${theme.spacing('base')};
    bottom: 12px;
    max-width: none;
  `}
`;
