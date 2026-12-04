'use client';

import styled from 'styled-components';

export const Textarea = styled.textarea`
  width: 100%;
  min-width: 0;
  min-height: 112px;
  padding: 9px;
  border: ${({ theme }) => theme.borderWidth('base')} solid
    ${({ theme }) => theme.color('quaternary')};
  border-radius: ${({ theme }) => theme.borderRadius('base')};
  background: ${({ theme }) => theme.color('formBackground')};
  color: ${({ theme }) => theme.color('formBackground', 'text')};
  font: inherit;
  line-height: 1.4;
  resize: vertical;

  &::placeholder {
    color: ${({ theme }) => theme.color('quaternary', 'emphasis')};
  }

  &:focus-visible {
    outline: 3px solid ${({ theme }) => theme.color('secondary')};
    outline-offset: 0;
  }

  &[aria-invalid='true'] {
    border-color: ${({ theme }) => theme.color('error')};
    background: ${({ theme }) => theme.color('error', 'emphasis')};
  }

  &:disabled {
    border-color: ${({ theme }) => theme.color('formBackground', 'emphasis')};
    color: ${({ theme }) => theme.color('quaternary', 'emphasis')};
  }
`;
