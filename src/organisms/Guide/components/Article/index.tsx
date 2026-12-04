'use client';

import styled, { css } from 'styled-components';

/**
 * How the guide sits: in the generator's settings column, ruled off under the
 * settings in the same voice; or flush in the homepage's column of shapes,
 * which has room for display-size headings.
 */
export type GuideFit = 'column' | 'flush';

export const Article = styled.article<{ $fit: GuideFit }>`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing('m')};
  color: ${({ theme }) => theme.color('background', 'text')};

  /* A little more room above each section's title than inside it. */
  & > section {
    margin-top: ${({ theme }) => theme.spacing('base')};
  }

  ${({ $fit, theme }) =>
    $fit === 'column' &&
    css`
      padding: 28px;
      border-top: ${theme.borderWidth('base')} solid
        ${theme.color('quaternary')};

      & > h2 {
        font-size: ${theme.fontSize('m')};
      }

      ${theme.mq.lessThan('tabletLandscape')`
            padding: ${theme.spacing('l')} ${theme.spacing('base')} 48px;
          `}
    `}
`;
