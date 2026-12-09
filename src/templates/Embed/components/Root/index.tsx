'use client';

import styled from 'styled-components';

/** Below this the embed shows one pane at a time. */
export const NARROW = '359px';
/** Below this the settings open as a drawer over the panes. */
export const COMPACT = '639px';

/**
 * The whole frame, and the container the embed's layout asks about: it's
 * sized by the host's iframe, not by the host's viewport.
 */
export const Root = styled.div`
  container: embed / size;
  height: 100dvh;
  min-height: 200px;

  /* Phones zoom into anything smaller when it takes focus. */
  @media (pointer: coarse) {
    & input,
    & select {
      font-size: max(16px, 1em);
    }
  }
`;
