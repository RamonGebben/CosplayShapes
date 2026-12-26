'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { useTheme } from 'styled-components';
import type { ModelSpec } from '~/utils/pattern';
import { Viewport } from './components/Viewport';
import { useModelScene } from './hooks/useModelScene';
import {
  INITIAL_LENS,
  panBy,
  rotateByDrag,
  rotateByKey,
  wheelFactor,
  zoomBy,
  zoomByKey,
} from '~/utils/modelScene';

export interface ModelViewProps {
  model: ModelSpec;
  /** The measurement whose edges are lit. */
  highlight?: string;
  label: string;
  /** Called once when the browser can't draw WebGL. */
  onUnavailable: () => void;
  /**
   * For a view inside someone else's page: a finger drag scrolls the page
   * until a tap wakes the model, and it sleeps again once focus leaves.
   */
  tapToTurn?: boolean;
  /**
   * For a close look: the wheel, a pinch or + and - zoom, and a two-finger
   * or Shift drag slides the view. Off, the page scrolls past it as ever.
   */
  zoomable?: boolean;
}

type Pointers = Map<number, { x: number; y: number }>;

const spread = (points: Array<{ x: number; y: number }>) =>
  Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);

const middle = (points: Array<{ x: number; y: number }>) => ({
  x: (points[0].x + points[1].x) / 2,
  y: (points[0].y + points[1].y) / 2,
});

/** The finished form, cel-shaded; drag or use the arrow keys to turn it. */
export const ModelView = ({
  model,
  highlight,
  label,
  onUnavailable,
  tapToTurn = false,
  zoomable = false,
}: ModelViewProps) => {
  const [awake, setAwake] = useState(!tapToTurn);
  const theme = useTheme();
  const container = useRef<HTMLDivElement>(null);
  const pointers = useRef<Pointers>(new Map());
  const colors = useMemo(
    () => ({
      body: theme.rawColor('tertiary'),
      ink: theme.rawColor('quaternary'),
      lit: theme.rawColor('secondary'),
    }),
    [theme],
  );
  const { setRotation, setLens } = useModelScene({
    container,
    model,
    highlight,
    colors,
    onUnavailable,
  });

  // React's wheel listener is passive, so it can't stop the page scrolling.
  useEffect(() => {
    const element = container.current;
    if (!zoomable || !element) return undefined;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      setLens(lens => zoomBy(lens, wheelFactor(event.deltaY, event.deltaMode)));
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [zoomable, setLens]);

  const onKeyDown = (event: KeyboardEvent) => {
    const rotated = rotateByKey({ yaw: 0, pitch: 0 }, event.key);
    // Ctrl, Cmd or Alt with + and - is the browser's own page zoom: leave it.
    const browserZoom = event.ctrlKey || event.metaKey || event.altKey;
    const zoomed =
      zoomable && !browserZoom ? zoomByKey(INITIAL_LENS, event.key) : undefined;
    if (rotated === undefined && zoomed === undefined) return;
    event.preventDefault();
    if (rotated !== undefined)
      setRotation(rotation => rotateByKey(rotation, event.key) ?? rotation);
    if (zoomed !== undefined)
      setLens(lens => zoomByKey(lens, event.key) ?? lens);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // Asleep, a finger belongs to the page: it may be a scroll.
    if (!awake && event.pointerType === 'touch') return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const held = pointers.current;
    const start = held.get(event.pointerId);
    if (!start) return;
    const before = [...held.values()];
    held.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const height = event.currentTarget.clientHeight || 1;
    const width = event.currentTarget.clientWidth || height;
    if (zoomable && held.size === 2) {
      // Two fingers: pinch to zoom, move together to slide the view.
      const after = [...held.values()];
      const [from, to] = [middle(before), middle(after)];
      setLens(lens =>
        panBy(
          zoomBy(lens, spread(after) / (spread(before) || 1)),
          to.x - from.x,
          to.y - from.y,
          height,
          width,
        ),
      );
      return;
    }
    // Without zoom, the first finger down keeps turning it and the rest
    // ride along; with zoom, a single finger turns and two pinch.
    const [first] = held.keys();
    if (zoomable ? held.size !== 1 : event.pointerId !== first) return;
    const [dx, dy] = [event.clientX - start.x, event.clientY - start.y];
    if (zoomable && event.shiftKey)
      setLens(lens => panBy(lens, dx, dy, height, width));
    else setRotation(rotation => rotateByDrag(rotation, dx, dy));
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
  };

  return (
    <Viewport
      ref={container}
      tabIndex={0}
      role="img"
      aria-roledescription="3D model"
      aria-label={
        zoomable
          ? `${label}. Use the arrow keys to turn it, + and - to zoom, Home to reset.`
          : `${label}. Use the arrow keys to turn it, Home to reset.`
      }
      $turnByTouch={awake}
      // Only a finished tap wakes the model, never a scroll that passed over
      // it; focus goes with it, so leaving puts it back to sleep.
      onClick={
        tapToTurn && !awake
          ? event => {
              setAwake(true);
              event.currentTarget.focus();
            }
          : undefined
      }
      onBlur={tapToTurn ? () => setAwake(false) : undefined}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
    />
  );
};
