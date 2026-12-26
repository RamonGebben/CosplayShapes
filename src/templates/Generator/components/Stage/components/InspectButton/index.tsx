'use client';

import styled from 'styled-components';
import { CloseButton } from '~/atoms/CloseButton';

/** The square icon button in the model's corner that opens it full screen. */
export const InspectButton = styled(CloseButton)`
  position: absolute;
  top: 0;
  right: 0;
  z-index: 1;
`;
