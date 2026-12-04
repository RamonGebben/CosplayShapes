'use client';

import styled from 'styled-components';
import { Row } from '~/atoms/Row';

/** A tier's title and its one-line summary, ruled off from its categories. */
export const TierHeader = styled(Row)`
  padding-bottom: ${({ theme }) => theme.spacing('base')};
  border-bottom: ${({ theme }) => theme.borderWidth('base')} solid
    ${({ theme }) => theme.color('quaternary')};
`;
