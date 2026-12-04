'use client';

import styled from 'styled-components';

/**
 * Labels a tier of the rail. Not a heading: the rail comes before the page's h1 in the source, and
 * headings there would put the shape list above the page's own title in the outline.
 */
export const GroupHeading = styled.p`
  margin: 0 4px 6px;
  font-size: ${({ theme }) => theme.fontSize('xxs')};
  font-weight: ${({ theme }) => theme.fontWeight('bold')};
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color('primary', 'emphasis')};

  ${({ theme }) => theme.mq.lessThan('tabletLandscape')`
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  `}
`;
