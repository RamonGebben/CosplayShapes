'use client';

import styled from 'styled-components';
import { Row } from '~/atoms/Row';

/** The strip under the panes: attribution, then the embed's own actions. */
export const Bar = styled(Row)`
  grid-area: bar;
  min-width: 0;
`;
