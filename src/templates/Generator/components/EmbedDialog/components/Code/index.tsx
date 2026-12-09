'use client';

import styled from 'styled-components';
import { Textarea } from '~/atoms/Textarea';

/** The snippet, set as code so its line breaks read. */
export const Code = styled(Textarea)`
  font-family: ${({ theme }) => theme.fontFamily('mono')};
  font-size: ${({ theme }) => theme.fontSize('xs')};
  white-space: pre;
`;
