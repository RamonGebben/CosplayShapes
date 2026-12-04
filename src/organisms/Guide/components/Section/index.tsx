'use client';

import styled from 'styled-components';

/**
 * One part of the guide, titled like the settings' own sections: condensed
 * caps over an ink rule.
 */
export const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing('s')};

  & > h3 {
    padding-bottom: 6px;
    border-bottom: ${({ theme }) => theme.borderWidth('base')} solid
      ${({ theme }) => theme.color('quaternary')};
    font-family: ${({ theme }) => theme.fontFamily('heading')};
    font-size: ${({ theme }) => theme.fontSize('m')};
    font-weight: 900;
    line-height: 1;
    text-transform: uppercase;
  }
`;
