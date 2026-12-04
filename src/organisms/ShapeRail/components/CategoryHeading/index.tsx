'use client';

import styled from 'styled-components';

/**
 * Holds a category's toggle; gone in the phone strip, where every shape shows and nothing folds. A
 * div, not a heading, for the same reason as the tier label.
 */
export const CategoryHeading = styled.div`
  ${({ theme }) => theme.mq.lessThan('tabletLandscape')`
    display: none;
  `}
`;
