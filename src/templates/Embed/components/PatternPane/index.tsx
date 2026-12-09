'use client';

import styled from 'styled-components';
import { Stack } from '~/atoms/Stack';

/** The paper the flat pattern is drawn on, fitted to whatever's left. */
export const PatternPane = styled(Stack)`
  position: relative;
  min-height: 0;
  overflow: hidden;

  & > :last-child {
    flex: 1;
    min-height: 0;
  }
`;
