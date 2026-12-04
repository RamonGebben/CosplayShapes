'use client';

import styled from 'styled-components';

/** Holds the guide: under the settings on a desktop, after the print bar on phones. */
export const GuideSlot = styled.div`
  ${({ theme }) => theme.mq.lessThan('tabletLandscape')`
    grid-area: guide;
  `}
`;
