'use client';

import styled from 'styled-components';

/** One shape to start an embed from: its icon over its name. */
export const Choice = styled.button.attrs({ type: 'button' })`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.spacing('xs')};
  width: 100%;
  min-height: 44px;
  padding: ${({ theme }) => theme.spacing('s')};
  border: ${({ theme }) => theme.borderWidth('base')} solid
    ${({ theme }) => theme.color('quaternary')};
  background: ${({ theme }) => theme.color('background', 'emphasis')};
  color: ${({ theme }) => theme.color('background', 'text')};
  font-size: ${({ theme }) => theme.fontSize('s')};
  font-weight: ${({ theme }) => theme.fontWeight('bold')};
  text-align: center;
  cursor: pointer;

  & svg {
    color: ${({ theme }) => theme.color('primary')};
  }

  @media (hover: hover) and (pointer: fine) {
    &:hover {
      background: ${({ theme }) => theme.color('tertiary')};
      color: ${({ theme }) => theme.color('tertiary', 'text')};
    }

    &:hover svg {
      color: inherit;
    }
  }
`;
