'use client';

import styled from 'styled-components';

/**
 * A question that opens to its answer. The answer stays in the page, folded,
 * so the column stays short while every answer is still there to read.
 */
export const QuestionItem = styled.details`
  border-bottom: 1px solid
    ${({ theme }) => theme.color('formBackground', 'emphasis')};

  & > summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: ${({ theme }) => theme.spacing('s')};
    padding: 10px 0;
    font-weight: ${({ theme }) => theme.fontWeight('bold')};
    cursor: pointer;
    list-style: none;
  }

  & > summary::-webkit-details-marker {
    display: none;
  }

  & > summary h4 {
    font: inherit;
  }

  &[open] > summary svg {
    transform: rotate(180deg);
  }

  & > summary:focus-visible {
    outline: 2px solid ${({ theme }) => theme.color('primary')};
    outline-offset: 2px;
  }

  @media (hover: hover) and (pointer: fine) {
    & > summary:hover {
      color: ${({ theme }) => theme.color('primary')};
    }
  }

  & > div {
    padding-bottom: ${({ theme }) => theme.spacing('s')};
  }
`;
