'use client';

import styled from 'styled-components';
import { Dialog } from '~/atoms/Dialog';

/**
 * The dialog, as near the whole screen as the backdrop's margin allows.
 * Laid out only while open, so the closed dialog stays hidden.
 */
export const Sheet = styled(Dialog)`
  width: calc(100vw - 24px);
  max-width: none;
  height: calc(100dvh - 24px);
  overflow: hidden;

  &[open] {
    display: flex;
    flex-direction: column;
  }
`;
