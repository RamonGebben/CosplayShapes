'use client';

import styled, { css } from 'styled-components';
import { COMPACT } from '../Root';

/**
 * The panes over the bar; in edit mode the settings take a column on the
 * left, or float over the panes once there's no room for one.
 */
export const Frame = styled.div<{ $editing: boolean }>`
  display: grid;
  height: 100%;
  grid-template:
    'stage' minmax(0, 1fr)
    'bar' auto / minmax(0, 1fr);

  ${({ $editing }) =>
    $editing &&
    css`
      @container embed (min-width: ${COMPACT}) {
        grid-template:
          'settings stage' minmax(0, 1fr)
          'bar bar' auto / minmax(260px, 34%) minmax(0, 1fr);
      }
    `}
`;
