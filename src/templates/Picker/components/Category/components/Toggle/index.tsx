'use client';

import styled from 'styled-components';

/** A category's heading row on the picker, which folds its tiles away. */
export const Toggle = styled.button`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing('base')};
  width: calc(100% + 24px);
  margin: 0 -12px;
  padding: 14px 12px;
  border: 0;
  background: none;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.15s ease-out;

  /* The name and its shapes take the row; the chevron keeps to the end. */
  & > span {
    flex: 1;
  }

  @media (hover: hover) and (pointer: fine) {
    &:hover {
      background: ${({ theme }) => theme.color('tertiary')};
    }
  }

  &:focus-visible {
    outline-offset: -3px;
  }
`;
