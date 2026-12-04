'use client';

import styled from 'styled-components';
import { Box } from '~/atoms/Box';

/** The rail's frame: a scrolling column on a desktop, a swiped strip on phones. */
export const Rail = styled(Box)`
  display: flex;
  flex-direction: column;
  position: relative;
  min-width: 0;
  gap: ${({ theme }) => theme.spacing('base')};
  padding: ${({ theme }) => theme.spacing('m')}
    ${({ theme }) => theme.spacing('base')};
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: ${({ theme }) => theme.color('primary', 'emphasis')}
    ${({ theme }) => theme.color('primary')};

  ${({ theme }) => theme.mq.lessThan('tabletLandscape')`
    flex-direction: row;
    align-items: center;
    padding: ${theme.spacing('s')} ${theme.spacing('base')};
    overflow-x: auto;
    overflow-y: hidden;

    /* Fingers swipe the strip; a mouse needs the scrollbar to reach its end. */
    @media (pointer: coarse) {
      scrollbar-width: none;
    }
  `}
`;
