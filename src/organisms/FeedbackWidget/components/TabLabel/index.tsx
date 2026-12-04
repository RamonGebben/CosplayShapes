'use client';

import styled from 'styled-components';

/** Vertical bottom-to-top label inside the right-edge feedback tab. */
export const TabLabel = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  writing-mode: vertical-rl;
  transform: rotate(180deg);
  line-height: 1;
`;
