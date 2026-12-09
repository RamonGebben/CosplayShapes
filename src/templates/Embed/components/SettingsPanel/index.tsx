'use client';

import styled from 'styled-components';
import { Box } from '~/atoms/Box';
import { COMPACT } from '../Root';

/**
 * The settings form: a scrolling column beside the panes, or a drawer over
 * them on a small frame, shown only while `$open`.
 */
export const SettingsPanel = styled(Box)<{ $open: boolean }>`
  grid-area: settings;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;

  @container embed (max-width: ${COMPACT}) {
    display: ${({ $open }) => ($open ? 'block' : 'none')};
    grid-area: stage;
    z-index: ${({ theme }) => theme.zIndex('modal')};
  }
`;
