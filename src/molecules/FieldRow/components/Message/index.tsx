'use client';

import styled from 'styled-components';
import { Caption } from '~/atoms/Typography';

/** A hint or error under the field, across every column of the row. */
export const Message = styled(Caption)`
  grid-column: 1 / -1;
  margin-top: ${({ theme }) => theme.spacing('xs')};
`;
