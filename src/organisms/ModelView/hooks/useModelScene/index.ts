import { useCallback, useEffect, useRef, type RefObject } from 'react';
import {
  applyLens,
  createRenderer,
  createScene,
  disposeScene,
  fillContent,
  fitCamera,
  panBy,
  renderScene,
  type Lens,
  type Rotation,
  type Scene,
  type SceneColors,
} from '~/utils/modelScene';
import type { ModelSpec } from '~/utils/pattern';

/**
 * Owns the live three.js scene and renders only when something changes,
 * never in a loop.
 */
export const useModelScene = ({
  container,
  model,
  highlight,
  colors,
  onUnavailable,
}: {
  container: RefObject<HTMLDivElement | null>;
  model: ModelSpec;
  highlight?: string;
  colors: SceneColors;
  onUnavailable: () => void;
}) => {
  const sceneRef = useRef<Scene | null>(null);

  // The seams are rebuilt for a new zoom at most once a frame, however many
  // wheel ticks or pinch moves arrive in it.
  const frame = useRef<number | undefined>(undefined);
  const drawnZoom = useRef(1);
  useEffect(
    () => () => {
      if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    },
    [],
  );

  useEffect(() => {
    const element = container.current;
    if (!element) return undefined;
    const renderer = createRenderer();
    if (!renderer) {
      onUnavailable();
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    element.appendChild(renderer.domElement);
    const current = createScene(renderer);
    sceneRef.current = current;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width === 0 || height === 0) return;
      renderer.setSize(width, height);
      current.camera.aspect = width / height;
      // A narrower view reaches less far sideways: pull the pan back in.
      current.lens = panBy(current.lens, 0, 0, height, width);
      // A new size changes how wide a seam looks: keep it fine.
      applyLens(current);
      renderScene(current);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      disposeScene(current);
      renderer.domElement.remove();
      sceneRef.current = null;
    };
  }, [container, onUnavailable]);

  useEffect(() => {
    const current = sceneRef.current;
    if (!current) return;
    fillContent(current, model, highlight, colors);
    // Filling draws the seams for the lens as it stands.
    drawnZoom.current = current.lens.zoom;
    renderScene(current);
  }, [model, highlight, colors]);

  const setRotation = useCallback(
    (update: (rotation: Rotation) => Rotation) => {
      const current = sceneRef.current;
      if (!current) return;
      current.rotation = update(current.rotation);
      renderScene(current);
    },
    [],
  );

  const setLens = useCallback((update: (lens: Lens) => Lens) => {
    const current = sceneRef.current;
    if (!current) return;
    current.lens = update(current.lens);
    if (frame.current !== undefined) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = undefined;
      const live = sceneRef.current;
      if (!live) return;
      if (live.lens.zoom === drawnZoom.current) fitCamera(live);
      else applyLens(live);
      drawnZoom.current = live.lens.zoom;
      renderScene(live);
    });
  }, []);

  return { setRotation, setLens };
};
