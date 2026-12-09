'use client';

import styled from 'styled-components';
import { Row } from '~/atoms/Row';

/** A settings group's title and its context, ruled off from its fields. */
export const Header = styled(Row)`
  margin-bottom: ${({ theme }) => theme.spacing('xxs')};

  & + * {
    border-top: ${({ theme }) => theme.borderWidth('base')} solid
      ${({ theme }) => theme.color('quaternary')};
  }
`;
