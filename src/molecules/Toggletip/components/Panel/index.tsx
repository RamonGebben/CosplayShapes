'use client';

import styled from 'styled-components';
import { Box } from '~/atoms/Box';

/** The help card, laid over what follows. */
export const Panel = styled(Box)`
  position: absolute;
  top: calc(100% + ${({ theme }) => theme.spacing('xs')});
  left: 0;
  right: 0;
  z-index: ${({ theme }) => theme.zIndex('dropdown')};
`;
