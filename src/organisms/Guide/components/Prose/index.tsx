'use client';

import styled from 'styled-components';

/** Copy rendered from Markdown: paragraphs, lists and subheadings at reading width. */
export const Prose = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing('s')};
  /* About 70 characters a line. Not in ch: Atkinson's zero, which ch measures, is nearly twice
     as wide as its average letter. */
  max-width: 32em;
  font-size: ${({ theme }) => theme.fontSize('base')};
  line-height: 1.55;
  text-wrap: pretty;

  & h4 {
    margin-top: ${({ theme }) => theme.spacing('xs')};
    font-weight: ${({ theme }) => theme.fontWeight('bold')};
  }

  & ul,
  & ol {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding-left: 1.3em;
  }

  & li::marker {
    color: ${({ theme }) => theme.color('quaternary', 'emphasis')};
  }

  & strong {
    font-weight: ${({ theme }) => theme.fontWeight('bold')};
  }

  & a {
    color: ${({ theme }) => theme.color('primary')};
    font-weight: ${({ theme }) => theme.fontWeight('bold')};
    text-decoration: underline;
    text-decoration-thickness: 1.5px;
    text-underline-offset: 3px;
  }

  @media (hover: hover) and (pointer: fine) {
    & a:hover {
      color: ${({ theme }) => theme.color('secondary', 'emphasis')};
    }
  }
`;
