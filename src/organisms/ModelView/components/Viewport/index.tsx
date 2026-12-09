'use client';

import styled from 'styled-components';

/** `$turnByTouch` off leaves a finger's drag to scroll the page around it. */
export const Viewport = styled.div<{ $turnByTouch?: boolean }>`
  position: relative;
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: ${({ $turnByTouch = true }) =>
    $turnByTouch ? 'none' : 'pan-x pan-y pinch-zoom'};

  &:active {
    cursor: grabbing;
  }

  & canvas {
    display: block;
  }

  &:focus-visible {
    outline-color: ${({ theme }) => theme.color('tertiary')};
    outline-offset: -3px;
  }
`;
