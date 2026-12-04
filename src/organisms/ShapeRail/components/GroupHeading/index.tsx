'use client';

import styled from 'styled-components';
import { Overline } from '~/atoms/Typography';

/**
 * Labels a tier of the rail. Not a heading: the rail comes before the page's h1 in the source, and
 * headings there would put the shape list above the page's own title in the outline. Read but not
 * shown in the phone strip.
 */
export const GroupHeading = styled(Overline).attrs({ $tone: 'muted' })`
  margin: 0 ${({ theme }) => theme.spacing('xxs')}
    ${({ theme }) => theme.spacing('xs')};

  ${({ theme }) => theme.mq.lessThan('tabletLandscape')`
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  `}
`;
