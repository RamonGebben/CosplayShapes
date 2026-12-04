'use client';

import styled from 'styled-components';

/**
 * The settings column and the shape's guide under it, scrolling together
 * beside the stage, so the page itself never scrolls past the generator on a
 * desktop. On phones it steps aside and its two parts take their own rows.
 */
export const Side = styled.div`
  grid-area: form;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  border-right: 1px solid
    ${({ theme }) => theme.color('formBackground', 'emphasis')};
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: ${({ theme }) => theme.color('formBackground', 'emphasis')}
    transparent;

  ${({ theme }) => theme.mq.lessThan('tabletLandscape')`
    display: contents;
  `}
`;
