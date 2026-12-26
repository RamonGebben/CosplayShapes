export interface Rotation {
  yaw: number;
  pitch: number;
}

export const INITIAL_ROTATION: Rotation = { yaw: -0.6, pitch: 0.38 };

const PITCH_LIMIT = { min: -0.7, max: 1.1 };

const STEP = Math.PI / 12;

export const clampPitch = (pitch: number) =>
  Math.min(PITCH_LIMIT.max, Math.max(PITCH_LIMIT.min, pitch));

/** Drag distance in px to a turn: a full turn across ~600px. */
export const rotateByDrag = (
  rotation: Rotation,
  dx: number,
  dy: number,
): Rotation => ({
  yaw: rotation.yaw + dx * 0.0105,
  pitch: clampPitch(rotation.pitch + dy * 0.0105),
});

/** Arrow keys turn the model 15°; Home puts it back. */
export const rotateByKey = (
  rotation: Rotation,
  key: string,
): Rotation | undefined => {
  switch (key) {
    case 'ArrowLeft':
      return { ...rotation, yaw: rotation.yaw - STEP };
    case 'ArrowRight':
      return { ...rotation, yaw: rotation.yaw + STEP };
    case 'ArrowUp':
      return { ...rotation, pitch: clampPitch(rotation.pitch - STEP) };
    case 'ArrowDown':
      return { ...rotation, pitch: clampPitch(rotation.pitch + STEP) };
    case 'Home':
      return INITIAL_ROTATION;
    default:
      return undefined;
  }
};

/**
 * How close the camera has come, and how far it has slid, while a maker
 * inspects the model: 1 is the whole model in view. The pan is in shares of
 * the visible height, so it holds while the zoom changes.
 */
export interface Lens {
  zoom: number;
  panX: number;
  panY: number;
}

export const INITIAL_LENS: Lens = { zoom: 1, panX: 0, panY: 0 };

export const ZOOM_LIMIT = { min: 1, max: 8 };

const ZOOM_STEP = 1.25;

/** How far the pan may reach, in shares of the visible height, at a zoom. */
const reachAt = (zoom: number) => (zoom - 1) / (2 * zoom);

/**
 * Zoomed by a factor, kept between the whole model and a close look. Backing
 * out draws the pan in with the shrinking reach, so the view never slides
 * past the model's edge.
 */
export const zoomBy = (lens: Lens, factor: number): Lens => {
  const zoom = Math.min(
    ZOOM_LIMIT.max,
    Math.max(ZOOM_LIMIT.min, lens.zoom * factor),
  );
  // Back out to the whole model and it comes back to the middle too.
  if (zoom === ZOOM_LIMIT.min) return INITIAL_LENS;
  const pull = zoom < lens.zoom ? reachAt(zoom) / reachAt(lens.zoom) : 1;
  return { zoom, panX: lens.panX * pull, panY: lens.panY * pull };
};

/** Px per wheel line and per page, for wheels that report in either. */
const WHEEL_LINE = 16;
const WHEEL_PAGE = 800;

/**
 * A mouse wheel's travel to a zoom factor: a notch is about 10%. `deltaMode`
 * is the WheelEvent's: 0 px, 1 lines, 2 pages.
 */
export const wheelFactor = (deltaY: number, deltaMode = 0) =>
  Math.exp(
    -deltaY *
      (deltaMode === 1 ? WHEEL_LINE : deltaMode === 2 ? WHEEL_PAGE : 1) *
      0.001,
  );

/**
 * Slid by a drag of dx, dy px on a view `width` by `height` px, so the model
 * follows the pointer; the pan reaches no further than the view's edge, which
 * sideways is the height's reach times the view's aspect.
 */
export const panBy = (
  lens: Lens,
  dx: number,
  dy: number,
  height: number,
  width = height,
): Lens => {
  // The whole model is already in view: there is nowhere to slide to.
  if (lens.zoom <= ZOOM_LIMIT.min) return lens;
  const reach = reachAt(lens.zoom);
  const reachX = (reach * width) / height;
  const clamp = (value: number, limit: number) =>
    Math.min(limit, Math.max(-limit, value));
  return {
    ...lens,
    panX: clamp(lens.panX - dx / (height * lens.zoom), reachX),
    panY: clamp(lens.panY + dy / (height * lens.zoom), reach),
  };
};

/** + and - zoom by a step, Home goes back to the whole model. */
export const zoomByKey = (lens: Lens, key: string): Lens | undefined => {
  switch (key) {
    case '+':
    case '=':
      return zoomBy(lens, ZOOM_STEP);
    case '-':
    case '_':
      return zoomBy(lens, 1 / ZOOM_STEP);
    case 'Home':
      return INITIAL_LENS;
    default:
      return undefined;
  }
};
