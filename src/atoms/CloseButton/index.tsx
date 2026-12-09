'use client';

import styled from 'styled-components';

export const CloseButton = styled.button.attrs({ type: 'button' })`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: ${({ theme }) => theme.borderWidth('base')} solid
    ${({ theme }) => theme.color('primary', 'text')};
  border-radius: ${({ theme }) => theme.borderRadius('base')};
  background: transparent;
  color: ${({ theme }) => theme.color('primary', 'text')};
  cursor: pointer;
  transition:
    background-color 0.15s ease-out,
    color 0.15s ease-out,
    border-color 0.15s ease-out;

  @media (hover: hover) and (pointer: fine) {
    &:hover:not(:disabled) {
      background: ${({ theme }) => theme.color('tertiary')};
      border-color: ${({ theme }) => theme.color('quaternary')};
      color: ${({ theme }) => theme.color('tertiary', 'text')};
    }
  }

  &:focus-visible {
    outline: 3px solid ${({ theme }) => theme.color('secondary')};
    outline-offset: 2px;
  }

  &:disabled {
    cursor: progress;
    opacity: 0.6;
  }
`;
