'use client';

import {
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
import { rotateByDrag, rotateByKey } from '~/utils/modelScene';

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
}

/** The finished form, cel-shaded; drag or use the arrow keys to turn it. */
export const ModelView = ({
  model,
  highlight,
  label,
  onUnavailable,
  tapToTurn = false,
}: ModelViewProps) => {
  const [awake, setAwake] = useState(!tapToTurn);
  const theme = useTheme();
  const container = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const colors = useMemo(
    () => ({
      body: theme.rawColor('tertiary'),
      ink: theme.rawColor('quaternary'),
      lit: theme.rawColor('secondary'),
    }),
    [theme],
  );
  const setRotation = useModelScene({
    container,
    model,
    highlight,
    colors,
    onUnavailable,
  });

  const onKeyDown = (event: KeyboardEvent) => {
    const turned = (rotation: Parameters<typeof rotateByKey>[0]) =>
      rotateByKey(rotation, event.key) ?? rotation;
    if (rotateByKey({ yaw: 0, pitch: 0 }, event.key) === undefined) return;
    event.preventDefault();
    setRotation(turned);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // Asleep, a finger belongs to the page: it may be a scroll.
    if (!awake && event.pointerType === 'touch') return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start) return;
    drag.current = { x: event.clientX, y: event.clientY };
    setRotation(rotation =>
      rotateByDrag(rotation, event.clientX - start.x, event.clientY - start.y),
    );
  };

  const endDrag = () => {
    drag.current = null;
  };

  return (
    <Viewport
      ref={container}
      tabIndex={0}
      role="img"
      aria-roledescription="3D model"
      aria-label={`${label}. Use the arrow keys to turn it, Home to reset.`}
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
    />
  );
};
