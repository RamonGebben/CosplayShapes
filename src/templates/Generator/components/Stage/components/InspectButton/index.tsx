'use client';

import styled from 'styled-components';
import { CloseButton } from '~/atoms/CloseButton';

/**
 * The square icon button in the model's bottom-left corner that opens it
 * full screen: clear of the feedback button, which sits over the top right.
 */
export const InspectButton = styled(CloseButton)`
  position: absolute;
  bottom: 0;
  left: 0;
  z-index: 1;
`;
