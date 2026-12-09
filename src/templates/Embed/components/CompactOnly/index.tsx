'use client';

import styled from 'styled-components';
import { COMPACT } from '../Root';

/**
 * Controls that only matter once the settings no longer fit beside the
 * panes, like the button that opens them as a drawer.
 */
export const CompactOnly = styled.div`
  display: none;

  @container embed (max-width: ${COMPACT}) {
    display: contents;
  }
`;
