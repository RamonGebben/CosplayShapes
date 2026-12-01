import { describe, expect, it } from 'vitest';
import { SHAPES, TIERS } from '.';

describe('shapes', () => {
  it('are plain data, so the server can hand them to client components', () => {
    expect(JSON.parse(JSON.stringify(TIERS))).toEqual(TIERS);
    expect(JSON.parse(JSON.stringify(SHAPES))).toEqual(SHAPES);
  });
});
