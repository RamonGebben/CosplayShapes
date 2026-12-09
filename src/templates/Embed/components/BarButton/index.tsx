'use client';

import styled from 'styled-components';
import { ActionButton } from '~/atoms/ActionButton';

/** An action in the bar, shorter than the generator's, full size by touch. */
export const BarButton = styled(ActionButton)`
  padding: 6px 12px;

  @media (pointer: coarse) {
    min-height: 44px;
  }
`;
