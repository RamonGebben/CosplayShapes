import { describe, expect, it } from 'vitest';
import { longestWord } from '.';

describe('longestWord', () => {
  it('counts the letters of the longest word', () => {
    expect(longestWord('Truncated cone')).toBe(9);
  });

  it('counts wide capitals as one and a half letters', () => {
    expect(longestWord('Mushroom hat')).toBe(9);
    expect(longestWord('Hat dome')).toBe(4.5);
  });
});
