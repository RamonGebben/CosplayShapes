'use client';

import styled from 'styled-components';

/**
 * The shape rail beside a page of reading. The rail stays in view while the
 * page scrolls; on phones it's the strip across the top, as everywhere else.
 */
export const Frame = styled.div`
  display: grid;
  grid-template-columns: 232px minmax(0, 1fr);
  min-height: 100svh;

  & > nav {
    position: sticky;
    top: 0;
    height: 100svh;
  }

  ${({ theme }) => theme.mq.lessThan('tabletLandscape')`
    grid-template-columns: minmax(0, 1fr);

    & > nav {
      position: static;
      height: auto;
    }
  `}
`;
