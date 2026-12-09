'use client';

import styled from 'styled-components';
import { Caption } from '~/atoms/Typography';
import { NARROW } from '../Root';

/** The pattern's one-line summary, cut short rather than wrapped. */
export const Summary = styled(Caption)`
  /* Basis 0: it gives way first, before the actions wrap. */
  flex: 1 1 0;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  @container embed (max-width: ${NARROW}) {
    display: none;
  }
`;
