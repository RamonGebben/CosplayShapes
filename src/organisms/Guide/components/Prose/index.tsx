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

  & code {
    font-family: ${({ theme }) => theme.fontFamily('mono')};
    font-size: 0.9em;
  }

  /* Code to copy, such as an embed snippet: kept as written, scrolled
     sideways rather than wrapped. */
  & pre {
    overflow-x: auto;
    padding: ${({ theme }) => theme.spacing('s')};
    border: ${({ theme }) => theme.borderWidth('s')} solid
      ${({ theme }) => theme.color('formBackground', 'emphasis')};
    background: ${({ theme }) => theme.color('formBackground')};
    color: ${({ theme }) => theme.color('formBackground', 'text')};
    font-size: ${({ theme }) => theme.fontSize('xs')};
    line-height: 1.5;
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

  /* Only links to shape pages: other pages have no icon to show. */
  ${SHAPES.map(({ slug }) => `& li a[href='/${slug}']::before`).join(',\n')} {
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
