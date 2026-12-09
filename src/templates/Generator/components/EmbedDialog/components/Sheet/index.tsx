'use client';

import styled from 'styled-components';
import { Dialog } from '~/atoms/Dialog';

/** The dialog, wide enough to preview an embed at a blog's column width. */
export const Sheet = styled(Dialog)`
  width: min(720px, calc(100vw - 24px));
`;
