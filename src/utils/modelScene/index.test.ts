import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getMaterial } from '~/utils/materials';
import { buildPattern } from '~/utils/pattern';
import { getExampleDims, getShape } from '~/utils/shapes';
import { bodyGeometry } from '.';
import { boxCorners, fitDistance } from './fit';
import {
  INITIAL_LENS,
  INITIAL_ROTATION,
  ZOOM_LIMIT,
  panBy,
  rotateByDrag,
  rotateByKey,
  wheelFactor,
  zoomBy,
  zoomByKey,
} from './rotation';

describe('rotateByKey', () => {
  it('turns the model with the arrow keys and resets on Home', () => {
    const turned = rotateByKey(INITIAL_ROTATION, 'ArrowRight');
    expect(turned?.yaw).toBeCloseTo(INITIAL_ROTATION.yaw + Math.PI / 12);
    expect(rotateByKey({ yaw: 3, pitch: 0 }, 'Home')).toEqual(INITIAL_ROTATION);
    expect(rotateByKey(INITIAL_ROTATION, 'a')).toBeUndefined();
  });

  it('never tips the model past its limits', () => {
    const tipped = Array.from({ length: 20 }).reduce<typeof INITIAL_ROTATION>(
      rotation => rotateByKey(rotation, 'ArrowDown') ?? rotation,
      INITIAL_ROTATION,
    );
    expect(tipped.pitch).toBe(1.1);
    expect(rotateByDrag(INITIAL_ROTATION, 0, -1000).pitch).toBe(-0.7);
  });
});

describe('fitDistance', () => {
  it('backs off further for a taller model', () => {
    const tan = Math.tan(Math.PI / 20);
    const squat = fitDistance(boxCorners(50, 20, 50), 0, tan, tan);
    const tall = fitDistance(boxCorners(50, 120, 50), 0, tan, tan);
    expect(tall).toBeGreaterThan(squat);
  });

  it('keeps every corner inside the frame at any yaw', () => {
    const tan = Math.tan(Math.PI / 20);
    const corners = boxCorners(40, 90, 25);
    const distance = fitDistance(corners, 0.4, tan, tan, 1);
    corners.forEach(([x, , z]) => {
      expect(Math.abs(x) / (distance - z)).toBeLessThanOrEqual(tan + 1e-9);
    });
  });
});

describe('bodyGeometry', () => {
  it.each(['ellipsoid', 'paraboloid-dish'] as const)(
    'turns the %s surface outwards',
    slug => {
      const shape = getShape(slug);
      const result = buildPattern(slug, {
        dims: getExampleDims(shape),
        options: { ends: true },
        material: getMaterial('eva'),
        thicknessMm: 0,
        seamMm: 0,
      });
      if (!result.ok) throw new Error(result.message);
      const geometry = bodyGeometry(result.pattern.model);
      geometry.computeBoundingBox();
      const centre = geometry.boundingBox!.getCenter(new THREE.Vector3());
      const position = geometry.getAttribute('position');
      const normal = geometry.getAttribute('normal');
      const outwards = Array.from({ length: position.count }, (_, index) => {
        const out = new THREE.Vector3(
          position.getX(index),
          position.getY(index),
          position.getZ(index),
        ).sub(centre);
        return (
          out.x * normal.getX(index) +
            out.y * normal.getY(index) +
            out.z * normal.getZ(index) >=
          0
        );
      });
      expect(outwards.filter(Boolean).length / outwards.length).toBeGreaterThan(
        0.95,
      );
    },
  );
  it('leaves the head opening open in a dish cap worn as a helmet', () => {
    const result = buildPattern('paraboloid-dish', {
      dims: {
        width: 400,
        depth: 360,
        height: 300,
        gores: 8,
        head: 570,
        ease: 50,
      },
      options: { ends: true, helmet: true },
      material: getMaterial('eva'),
      thicknessMm: 0,
      seamMm: 0,
    });
    if (!result.ok) throw new Error(result.message);
    const geometry = bodyGeometry(result.pattern.model);
    const position = geometry.getAttribute('position');
    const index = geometry.getIndex()!;
    const hole = 620 / (2 * Math.PI);
    // No triangle reaches into the opening: every corner is at least its
    // radius from the axis, the pole of the dish aside.
    const points = Array.from({ length: index.count }, (_, at) => {
      const vertex = index.getX(at);
      return [
        position.getX(vertex),
        position.getY(vertex),
        position.getZ(vertex),
      ];
    });
    const rimY = Math.min(...points.map(([, y]) => y));
    points
      .filter(([, y]) => Math.abs(y - rimY) < 1e-6)
      .forEach(([x, , z]) =>
        expect(Math.hypot(x, z)).toBeGreaterThanOrEqual(hole - 1e-3),
      );
  });
});

describe('zoom and pan', () => {
  it('zooms between the whole model and eight times closer', () => {
    expect(zoomBy(INITIAL_LENS, 100).zoom).toBe(ZOOM_LIMIT.max);
    expect(zoomBy(INITIAL_LENS, 0.01)).toEqual(INITIAL_LENS);
  });

  it('comes back to the middle when zoomed all the way out', () => {
    const slid = panBy(zoomBy(INITIAL_LENS, 4), 200, 100, 400);
    expect(slid.panX).not.toBe(0);
    expect(zoomBy(slid, 0.1)).toEqual(INITIAL_LENS);
  });

  it('slides the view no further than the model’s edge', () => {
    const lens = zoomBy(INITIAL_LENS, 2);
    const far = panBy(lens, -100000, 100000, 400);
    expect(far.panX).toBeCloseTo(0.25, 9);
    expect(far.panY).toBeCloseTo(0.25, 9);
  });

  it('can’t slide the whole model, which is already in view', () => {
    expect(panBy(INITIAL_LENS, 300, 300, 400)).toEqual(INITIAL_LENS);
  });

  it('follows the pointer: a drag right moves the view left', () => {
    const lens = zoomBy(INITIAL_LENS, 2);
    expect(panBy(lens, 40, 0, 400).panX).toBeCloseTo(-40 / 800, 9);
  });

  it('zooms with + and -, and Home goes back to the whole model', () => {
    const closer = zoomByKey(INITIAL_LENS, '+');
    expect(closer?.zoom).toBeCloseTo(1.25, 9);
    expect(zoomByKey(closer!, '-')).toEqual(INITIAL_LENS);
    expect(zoomByKey(closer!, 'Home')).toEqual(INITIAL_LENS);
    expect(zoomByKey(INITIAL_LENS, 'a')).toBeUndefined();
  });

  it('turns a wheel notch up into a little zoom in', () => {
    expect(wheelFactor(-100)).toBeGreaterThan(1);
    expect(wheelFactor(100)).toBeLessThan(1);
  });

  it('reads a wheel that counts in lines as far as one in px', () => {
    expect(wheelFactor(3, 1)).toBeCloseTo(wheelFactor(48), 9);
  });

  it('slides further sideways on a wide view, as far as its edge', () => {
    const lens = zoomBy(INITIAL_LENS, 2);
    const far = panBy(lens, -100000, 0, 400, 800);
    expect(far.panX).toBeCloseTo(0.5, 9);
  });

  it('draws the pan in when backing out, so it stays within reach', () => {
    const slid = panBy(zoomBy(INITIAL_LENS, 8), -100000, 100000, 400);
    const backed = zoomBy(slid, 0.25);
    expect(backed.zoom).toBe(2);
    expect(backed.panX).toBeCloseTo(0.25, 9);
    expect(backed.panY).toBeCloseTo(0.25, 9);
  });
});
