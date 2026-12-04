'use client';

import styled from 'styled-components';

/**
 * Edge tab fixed to the right-middle of the viewport so users can report bugs
 * or send corrections from anywhere, including mobile, without scrolling.
 */
export const TabButton = styled.button.attrs({ type: 'button' })`
  position: fixed;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
  z-index: ${({ theme }) => theme.zIndex('sticky')};
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 12px 7px;
  border: ${({ theme }) => theme.borderWidth('base')} solid
    ${({ theme }) => theme.color('quaternary')};
  border-right: 0;
  border-radius: ${({ theme }) => theme.borderRadius('base')};
  background: ${({ theme }) => theme.color('quaternary')};
  color: ${({ theme }) => theme.color('quaternary', 'text')};
  font-size: ${({ theme }) => theme.fontSize('xs')};
  font-weight: ${({ theme }) => theme.fontWeight('bold')};
  letter-spacing: 0.04em;
  text-transform: uppercase;
  cursor: pointer;
  transition:
    background-color 0.15s ease-out,
    color 0.15s ease-out;

  @media (hover: hover) and (pointer: fine) {
    &:hover {
      background: ${({ theme }) => theme.color('tertiary')};
      color: ${({ theme }) => theme.color('tertiary', 'text')};
    }
  }

  &:focus-visible {
    outline: 3px solid ${({ theme }) => theme.color('secondary')};
    outline-offset: 2px;
  }

  @media print {
    display: none;
  }
`;
