'use client';

import styled from 'styled-components';

/** The embed as it'll look, live, at the height the snippet gives it. */
export const Preview = styled.iframe`
  display: block;
  width: 100%;
  border: ${({ theme }) => theme.borderWidth('s')} solid
    ${({ theme }) => theme.color('formBackground', 'emphasis')};
`;
