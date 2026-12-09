'use client';

import styled from 'styled-components';

/**
 * A live CosplayShapes embed on one of the site's own pages: the snippet
 * builder's preview and the embedding guide's demo. Fills its column; the
 * height comes from the `height` attribute, as in the snippet.
 */
export const EmbedFrame = styled.iframe`
  display: block;
  width: 100%;
  border: ${({ theme }) => theme.borderWidth('s')} solid
    ${({ theme }) => theme.color('formBackground', 'emphasis')};
`;
