'use client';

import styled from 'styled-components';

export const Title = styled.h2`
  margin: 0;
  font-family: ${({ theme }) => theme.fontFamily('heading')};
  font-size: ${({ theme }) => theme.fontSize('m')};
  font-weight: 900;
  line-height: 1;
  letter-spacing: 0.02em;
  text-transform: uppercase;
`;
