'use client';

import styled, { css } from 'styled-components';
import type { EmbedLayout } from '~/utils/embedProtocol';
import { NARROW } from '../Root';

const SIDE = css`
  grid-template: minmax(0, 1fr) / minmax(0, 2fr) minmax(0, 3fr);
`;

const STACK = css`
  grid-template: minmax(0, 2fr) minmax(0, 3fr) / minmax(0, 1fr);
`;

/**
 * Model and flat pattern: side by side or stacked, as asked, or by the
 * stage's own shape. Too narrow for two, only the chosen one shows.
 */
export const Panes = styled.div<{ $layout: EmbedLayout; $single: boolean }>`
  display: grid;
  height: 100%;

  ${({ $layout }) => ($layout === 'stack' ? STACK : SIDE)}

  ${({ $layout }) =>
    $layout === 'auto' &&
    css`
      @container stage (orientation: portrait) {
        ${STACK}
      }
    `}

  ${({ $single }) =>
    $single &&
    css`
      grid-template: minmax(0, 1fr) / minmax(0, 1fr);
    `}

  @container embed (max-width: ${NARROW}) {
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);

    & > [data-narrow-hidden='true'] {
      display: none;
    }
  }
`;
