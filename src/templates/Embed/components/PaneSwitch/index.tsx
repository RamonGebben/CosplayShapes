'use client';

import styled from 'styled-components';
import { NARROW } from '../Root';

/**
 * The model/pattern toggle, floated over the one pane a narrow frame shows,
 * so the bar under it stays one line.
 */
export const PaneSwitch = styled.div`
  position: absolute;
  top: ${({ theme }) => theme.spacing('xs')};
  right: ${({ theme }) => theme.spacing('xs')};
  z-index: ${({ theme }) => theme.zIndex('dropdown')};
  display: none;

  @container embed (max-width: ${NARROW}) {
    display: block;
  }
`;
