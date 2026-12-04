'use client';

import styled, { css } from 'styled-components';
import { Stack } from '~/atoms/Stack';

/**
 * How the guide sits: in the generator's settings column, ruled off under the
 * settings in the same voice; or flush in the homepage's column of shapes,
 * which has room for display-size headings.
 */
export type GuideFit = 'column' | 'flush';

export const Article = styled(Stack)<{ $fit: GuideFit }>`
  color: ${({ theme }) => theme.color('background', 'text')};

  /* A little more room above each section's title than inside it. */
  & > section {
    margin-top: ${({ theme }) => theme.spacing('base')};
  }

  ${({ $fit, theme }) =>
    $fit === 'column' &&
    css`
      padding: ${theme.spacing('m')};
      border-top: ${theme.borderWidth('base')} solid
        ${theme.color('quaternary')};

      ${theme.mq.lessThan('tabletLandscape')`
        padding: ${theme.spacing('l')} ${theme.spacing('base')} ${theme.spacing('xl')};
      `}
    `}
`;
