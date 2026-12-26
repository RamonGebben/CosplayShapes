'use client';

import styled from 'styled-components';

/**
 * Read by screen readers, hidden on screen. Pinned to the top-left of its
 * containing block: left where it falls, a label low down in a scrolling
 * column that isn't positioned would hang past it and stretch the page.
 */
export const VisuallyHidden = styled.span`
  position: absolute;
  top: 0;
  left: 0;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`;
