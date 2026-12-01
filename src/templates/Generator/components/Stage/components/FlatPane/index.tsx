'use client';

import styled from 'styled-components';

/** The paper side of the diagonal, below the pane's heading. */
export const FlatPane = styled.div<{ $alone: boolean }>`
  position: absolute;
  top: 100px;
  right: 12px;
  /* Clear of the footer: the line key over the view toggles. */
  bottom: 84px;
  left: ${({ $alone }) => ($alone ? '36%' : '44%')};

  ${({ theme }) => theme.mq.lessThan('tabletLandscape')`
    top: 48%;
    right: 0;
    bottom: 56px;
    left: 0;
  `}
`;
