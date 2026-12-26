'use client';

import { useTheme } from 'styled-components';

/**
 * A slice through the material at a bevelled edge, pattern side up, with
 * the cut line dashed: `in` slopes in under the piece, a plain angle;
 * `out` slopes out past the cut line, a negative one.
 */
export const BevelProfile = ({ slope }: { slope: 'in' | 'out' }) => {
  const theme = useTheme();
  const ink = theme.color('quaternary');
  const bottom = slope === 'in' ? 13 : 27;
  return (
    <svg width="30" height="16" viewBox="0 0 30 16" aria-hidden="true">
      <path
        d={`M0 2H20L${bottom} 14H0`}
        fill={ink}
        fillOpacity="0.15"
        stroke={ink}
        strokeWidth="1"
      />
      <path
        d={`M20 2L${bottom} 14`}
        stroke={theme.color('secondary')}
        strokeWidth="2.5"
      />
      <path d="M20 0V16" stroke={ink} strokeDasharray="2 1.5" />
    </svg>
  );
};
