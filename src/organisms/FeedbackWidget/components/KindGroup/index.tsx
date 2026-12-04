'use client';

import styled from 'styled-components';
import { Grid } from '~/atoms/Grid';

/**
 * The type selector. A gap one rule wide over an ink ground draws crisp ink
 * dividers between the choices.
 */
export const KindGroup = styled(Grid)`
  gap: ${({ theme }) => theme.borderWidth('base')};
`;
