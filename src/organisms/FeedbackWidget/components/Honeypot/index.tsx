'use client';

import styled from 'styled-components';

/** Offscreen spam trap hidden from visual layout and assistive tech. */
export const Honeypot = styled.div`
  position: absolute;
  left: -9999px;
  width: 1px;
  height: 1px;
  overflow: hidden;
`;
