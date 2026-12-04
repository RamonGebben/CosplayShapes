'use client';

import styled from 'styled-components';
import { blocksCss, boxBlocks, type BoxProps } from '~/utils/layoutStyles';

export type { BoxProps, Surface } from '~/utils/layoutStyles';

/**
 * A plain block with spacing, a surface and a rule: the paper card, the ink
 * bar, the highlight note. Stack, Row, Grid and Section take the same props.
 */
export const Box = styled.div<BoxProps>`
  ${({ theme, ...props }) => blocksCss(theme, boxBlocks(theme, props))}
`;
