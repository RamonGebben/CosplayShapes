'use client';

import styled from 'styled-components';
import { Row } from '~/atoms/Row';
import { toneColor } from '~/utils/textStyles';

/** The line key, set small and muted; left off phones, where space is short. */
export const List = styled(Row)`
  font-size: ${({ theme }) => theme.fontSize('xs')};
  color: ${({ theme }) => toneColor(theme, 'muted')};

  ${({ theme }) => theme.mq.lessThan('tabletLandscape')`
    display: none;
  `}
`;
