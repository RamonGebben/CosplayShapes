'use client';

import styled, { css } from 'styled-components';
import { shapeIconUri } from '~/atoms/ShapeIcon';
import { SHAPES } from '~/utils/shapes';

/**
 * In a list, a link to a shape page leads with that shape's line icon, as the
 * rail and the related links do. Drawn as a mask so it takes the link's colour.
 */
const shapeLinkIcons = SHAPES.map(
  ({ slug }) => css`
    & li a[href='/${slug}']::before {
      mask-image: ${shapeIconUri(slug)};
    }
  `,
);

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
    gap: 6px;
  }

  /* The picker's square fact bullets. */
  & ul {
    list-style: none;
  }

  & ul > li {
    position: relative;
    padding-left: 20px;
  }

  & ul > li::before {
    content: '';
    position: absolute;
    top: 0.5em;
    left: 0;
    width: 10px;
    height: 10px;
    background: ${({ theme }) => theme.color('tertiary')};
  }

  & ol {
    padding-left: 1.4em;
  }

  & ol > li::marker {
    font-weight: ${({ theme }) => theme.fontWeight('bold')};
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

  & li a[href^='/']::before {
    content: '';
    display: inline-block;
    width: 1.15em;
    height: 1.15em;
    margin-right: 0.3em;
    vertical-align: -0.25em;
    background: currentColor;
    mask-size: contain;
    mask-repeat: no-repeat;
  }

  ${shapeLinkIcons}

  @media (hover: hover) and (pointer: fine) {
    & a:hover {
      color: ${({ theme }) => theme.color('background', 'text')};
    }
  }
`;
