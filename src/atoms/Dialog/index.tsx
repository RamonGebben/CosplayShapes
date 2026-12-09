'use client';

import styled from 'styled-components';

/** Native modal dialog styled as a crisp ink-ruled paper card. */
export const Dialog = styled.dialog`
  margin: auto;
  padding: 0;
  width: min(460px, calc(100vw - 24px));
  max-height: calc(100dvh - 24px);
  overflow: auto;
  border: ${({ theme }) => theme.borderWidth('base')} solid
    ${({ theme }) => theme.color('quaternary')};
  border-radius: ${({ theme }) => theme.borderRadius('base')};
  background: ${({ theme }) => theme.color('background', 'emphasis')};
  color: ${({ theme }) => theme.color('background', 'text')};
  z-index: ${({ theme }) => theme.zIndex('modal')};

  &::backdrop {
    background: rgba(18, 18, 18, 0.55);
  }
`;
