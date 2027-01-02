import { describe, expect, it } from 'vitest';
import { SHAPES, TIERS, getShape, resolveDims, resolveOptions } from '.';

describe('shapes', () => {
  it('are plain data, so the server can hand them to client components', () => {
    expect(JSON.parse(JSON.stringify(TIERS))).toEqual(TIERS);
    expect(JSON.parse(JSON.stringify(SHAPES))).toEqual(SHAPES);
  });

  it('keeps a bowed cylinder’s bottom the same as its top until it is set apart', () => {
    const shape = getShape('bowed-cylinder');
    const dims = { top: 500, middle: 700, bottom: 650, height: 300, gores: 8 };
    expect(resolveDims(shape, dims, {}).bottom).toBe(500);
    expect(resolveDims(shape, dims, { setBottom: true }).bottom).toBe(650);
  });

  it('turns an option off while any option above it is off', () => {
    const shape = getShape('ellipsoid');
    expect(
      resolveOptions(shape, { open: false, ends: true, helmet: true }),
    ).toEqual({ open: false, ends: false, helmet: false });
    expect(
      resolveOptions(shape, { open: true, ends: true, helmet: true }),
    ).toEqual({ open: true, ends: true, helmet: true });
  });
});
