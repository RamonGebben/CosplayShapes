'use client';

import styled from 'styled-components';
import { Heading } from '~/atoms/Typography';

/** A guide section's title, over an ink rule like the settings' own. */
export const SectionTitle = styled(Heading)`
  padding-bottom: ${({ theme }) => theme.spacing('xs')};
  border-bottom: ${({ theme }) => theme.borderWidth('base')} solid
    ${({ theme }) => theme.color('quaternary')};
`;
