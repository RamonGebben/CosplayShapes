import * as THREE from 'three';
import type { ModelLine, ModelSpec } from '~/utils/pattern';
import { boxCorners, fitDistance } from './fit';
import {
  INITIAL_LENS,
  INITIAL_ROTATION,
  type Lens,
  type Rotation,
} from './rotation';

export { boxCorners, fitDistance } from './fit';
export {
  INITIAL_LENS,
  INITIAL_ROTATION,
  ZOOM_LIMIT,
  clampPitch,
  panBy,
  rotateByDrag,
  rotateByKey,
  wheelFactor,
  zoomBy,
  zoomByKey,
  type Lens,
  type Rotation,
} from './rotation';

export interface SceneColors {
  body: string;
  ink: string;
  lit: string;
}

export interface Scene {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  pivot: THREE.Group;
  content: THREE.Group;
  gradient: THREE.DataTexture;
  rotation: Rotation;
  lens: Lens;
  /** The seams drawn as tubes, kept to keep them fine as the view changes. */
  tubes: Array<{
    mesh: THREE.Mesh;
    line: ModelLine;
    radius: number;
    kind: 'lit' | 'ink';
  }>;
  /**
   * The ink outline round the body, the model's centre it scales on and
   * half the model's size, which its growth is a share of.
   */
  hull?: { mesh: THREE.Mesh; centre: THREE.Vector3; half: number };
  /** Points on the model, kept to refit the camera on resize. */
  corners: Array<readonly [number, number, number]>;
}

/** Three tones and hard steps between them: the cel-shading ramp. */
const celRamp = () => {
  const texture = new THREE.DataTexture(
    new Uint8Array([110, 190, 255]),
    3,
    1,
    THREE.RedFormat,
  );
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.needsUpdate = true;
  return texture;
};

const toVector = ([x, y, z]: readonly [number, number, number]) =>
  new THREE.Vector3(x, y, z);

/** A grid of rings, stitched round and down, with smooth shading. */
const POLE_MM = 1e-6;

/** Whether a ring has shrunk to a single point: a pole. */
const isPole = (row: Array<readonly [number, number, number]>) =>
  row.every(
    point =>
      Math.hypot(
        point[0] - row[0][0],
        point[1] - row[0][1],
        point[2] - row[0][2],
      ) < POLE_MM,
  );

/**
 * Gives every copy of a pole's point one normal, the average of theirs, so
 * the tip shades as one point rather than a star of slivers.
 */
const smoothPole = (
  normals: THREE.BufferAttribute,
  from: number,
  count: number,
) => {
  const sum = Array.from({ length: count }, (_, index) =>
    new THREE.Vector3().fromBufferAttribute(normals, from + index),
  )
    .reduce((total, normal) => total.add(normal), new THREE.Vector3())
    .normalize();
  Array.from({ length: count }, (_, index) =>
    normals.setXYZ(from + index, sum.x, sum.y, sum.z),
  );
};

/**
 * A grid of rings, stitched round and down, with smooth shading. A flat cap
 * gets its own copy of the rim so the edge between them stays crisp; with a
 * hole it runs from the rim in to a circle round the hole, not to a point.
 */
const surfaceGeometry = (
  rows: Array<Array<readonly [number, number, number]>>,
  capped: boolean,
  capHole?: number,
) => {
  const around = rows[0].length;
  const last = rows[rows.length - 1];
  const centre = last
    .reduce((sum, point) => sum.add(toVector(point)), new THREE.Vector3())
    .divideScalar(around);
  // In the cap's middle: a point, or the ring round the hole.
  const inner =
    capHole === undefined
      ? [centre.x, centre.y, centre.z]
      : last.flatMap(point => {
          const out = toVector(point).sub(centre).setY(0).normalize();
          return [
            centre.x + out.x * capHole,
            centre.y,
            centre.z + out.z * capHole,
          ];
        });
  const positions = [
    ...rows.flatMap(row => row.flatMap(point => [...point])),
    ...(capped ? [...last.flatMap(point => [...point]), ...inner] : []),
  ];
  const at = (row: number, index: number) => row * around + (index % around);
  const quads = rows
    .slice(1)
    .flatMap((_, row) =>
      Array.from({ length: around }, (__, index) => [
        at(row, index),
        at(row, index + 1),
        at(row + 1, index),
        at(row, index + 1),
        at(row + 1, index + 1),
        at(row + 1, index),
      ]).flat(),
    );
  const capRim = rows.length;
  const middle = (rows.length + 1) * around;
  const hole = capRim + 1;
  // A fan in to the middle point, or a quad in to the hole's ring.
  const capTriangles = (index: number) =>
    capHole === undefined
      ? [at(capRim, index), at(capRim, index + 1), middle]
      : [
          at(capRim, index),
          at(capRim, index + 1),
          at(hole, index + 1),
          at(capRim, index),
          at(hole, index + 1),
          at(hole, index),
        ];
  const cap = capped
    ? Array.from({ length: around }, (_, index) => capTriangles(index)).flat()
    : [];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setIndex([...quads, ...cap]);
  geometry.computeVertexNormals();
  const normals = geometry.getAttribute('normal') as THREE.BufferAttribute;
  if (isPole(rows[0])) smoothPole(normals, 0, around);
  if (isPole(last)) smoothPole(normals, at(rows.length - 1, 0), around);
  return geometry;
};

export const bodyGeometry = (model: ModelSpec) => {
  if (model.kind === 'surface')
    return surfaceGeometry(model.rows, model.capped, model.capHole);
  if (model.kind === 'lathe')
    return new THREE.LatheGeometry(
      model.profile.map(
        ([radius, y]) => new THREE.Vector2(Math.max(radius, 1e-4), y),
      ),
      128,
    );
  const positions = model.faces.flatMap(face =>
    face
      .slice(1, -1)
      .flatMap((_, index) => [face[0], face[index + 1], face[index + 2]])
      .flatMap(vertex => [...model.vertices[vertex]]),
  );
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.computeVertexNormals();
  return geometry;
};

const tubeGeometry = (line: ModelLine, radius: number) => {
  const path = new THREE.CurvePath<THREE.Vector3>();
  line.points
    .slice(1)
    .forEach((point, index) =>
      path.add(
        new THREE.LineCurve3(toVector(line.points[index]), toVector(point)),
      ),
    );
  return new THREE.TubeGeometry(path, line.points.length * 2, radius, 8, false);
};

const UP = new THREE.Vector3(0, 1, 0);

/** A straight seam: two points, drawn as a scaled unit cylinder. */
const isStraight = (line: ModelLine) => line.points.length === 2;

/**
 * A seam as a thin tube, since WebGL lines are always one pixel wide. A
 * straight one shares `unit`, a cylinder one wide and long stood on end,
 * turned and stretched onto its edge, so changing its width later is only a
 * rescale; a curved one gets a tube of its own.
 */
const tube = (
  line: ModelLine,
  radius: number,
  material: THREE.Material,
  unit: THREE.BufferGeometry,
) => {
  if (!isStraight(line))
    return new THREE.Mesh(tubeGeometry(line, radius), material);
  const [from, to] = line.points.map(toVector);
  const mesh = new THREE.Mesh(unit, material);
  const length = from.distanceTo(to);
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  if (length > 0)
    mesh.quaternion.setFromUnitVectors(UP, to.clone().sub(from).normalize());
  mesh.scale.set(radius, length, radius);
  return mesh;
};

/** How much bigger than the body its ink outline is drawn, unzoomed. */
const HULL_GROWTH = 0.035;

/**
 * The widest a lit seam, an ink seam and the outline get on screen, in CSS
 * pixels, so a big view or a close zoom never swells them into bands.
 */
const MAX_PX = { lit: 3, ink: 1.5, outline: 4 };

/** How much of the model one CSS pixel covers, through the lens. */
const unitsPerPixel = (current: Scene) => {
  const height =
    current.renderer.getSize(new THREE.Vector2()).y || FALLBACK_HEIGHT_PX;
  const tanHalfHeight = Math.tan(
    THREE.MathUtils.degToRad(current.camera.fov) / 2,
  );
  const visible =
    (2 * current.camera.position.z * tanHalfHeight) / current.lens.zoom;
  return visible / height;
};

/** A view not laid out yet is taken to be this tall. */
const FALLBACK_HEIGHT_PX = 300;

/**
 * Keeps seams and the outline fine lines: as wide as the model's size
 * suggests in a small view, but never wider on screen than MAX_PX, however
 * big the view or close the zoom. Call after fitCamera.
 */
const fitLines = (current: Scene) => {
  const { zoom } = current.lens;
  const perPixel = unitsPerPixel(current);
  current.tubes.forEach(({ mesh, line, radius, kind }) => {
    const width = Math.min(radius / zoom, MAX_PX[kind] * perPixel);
    // A straight seam only rescales; a curved one is rebuilt.
    if (isStraight(line)) {
      mesh.scale.x = width;
      mesh.scale.z = width;
      return;
    }
    mesh.geometry.dispose();
    mesh.geometry = tubeGeometry(line, width);
  });
  if (current.hull) {
    const { mesh, centre, half } = current.hull;
    const growth = Math.min(
      HULL_GROWTH / zoom,
      (MAX_PX.outline * perPixel) / (half || 1),
    );
    mesh.scale.setScalar(1 + growth);
    mesh.position.copy(centre).multiplyScalar(-growth);
  }
};

const inkLine = (line: ModelLine, material: THREE.LineBasicMaterial) =>
  new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(line.points.map(toVector)),
    material,
  );

const disposeChildren = (group: THREE.Group) => {
  group.traverse(object => {
    if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
      object.geometry.dispose();
      const materials = Array.isArray(object.material)
        ? object.material
        : [object.material];
      materials.forEach(material => material.dispose());
    }
  });
  group.clear();
};

/** At most this many vertices are checked when framing the model. */
const FIT_SAMPLES = 1500;

/**
 * The model's vertices, centred and thinned out. Fitting to these rather than
 * the bounding box frames round shapes tightly: a box's corners sit about 40%
 * outside a cylinder when it turns.
 */
const outlinePoints = (
  geometry: THREE.BufferGeometry,
  centre: THREE.Vector3,
) => {
  const position = geometry.getAttribute('position');
  const step = Math.max(1, Math.floor(position.count / FIT_SAMPLES));
  return Array.from(
    { length: Math.floor(position.count / step) },
    (_, index) =>
      [
        position.getX(index * step) - centre.x,
        position.getY(index * step) - centre.y,
        position.getZ(index * step) - centre.z,
      ] as const,
  );
};

/**
 * Puts the model in the scene: a cel-shaded body with an ink outline, its
 * seams in ink and the `highlight` measurement lit as a tube.
 */
export const fillContent = (
  current: Scene,
  model: ModelSpec,
  highlight: string | undefined,
  colors: SceneColors,
) => {
  disposeChildren(current.content);
  const geometry = bodyGeometry(model);
  geometry.computeBoundingBox();
  const box = geometry.boundingBox ?? new THREE.Box3();
  const centre = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3()).length();
  const body = new THREE.Mesh(
    geometry,
    new THREE.MeshToonMaterial({
      color: colors.body,
      gradientMap: current.gradient,
      side: THREE.DoubleSide,
    }),
  );
  const hull = new THREE.Mesh(
    geometry.clone(),
    new THREE.MeshBasicMaterial({ color: colors.ink, side: THREE.BackSide }),
  );
  const ink = new THREE.LineBasicMaterial({ color: colors.ink });
  const litMaterial = new THREE.MeshBasicMaterial({ color: colors.lit });
  // One cylinder shared by every straight seam, stretched onto each.
  const unit = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
  const inkSeam = new THREE.MeshBasicMaterial({ color: colors.ink });
  // In one pass: the lit seams and a solid's seams as tubes, the rest of a
  // smooth model's lines as plain ink.
  const { meshes, plain } = model.lines.reduce<{
    meshes: Scene['tubes'];
    plain: Array<THREE.Line>;
  }>(
    (sorted, line) => {
      const lit = Boolean(highlight && line.keys.includes(highlight));
      if (!lit && model.kind !== 'solid')
        return { ...sorted, plain: [...sorted.plain, inkLine(line, ink)] };
      const kind = lit ? 'lit' : 'ink';
      const radius = size * (lit ? 0.009 : 0.004);
      const mesh = tube(line, radius, lit ? litMaterial : inkSeam, unit);
      return {
        ...sorted,
        meshes: [...sorted.meshes, { mesh, line, radius, kind }],
      };
    },
    { meshes: [], plain: [] },
  );
  current.tubes = meshes;
  current.hull = { mesh: hull, centre, half: size / 2 };
  current.content.add(hull, body, ...meshes.map(({ mesh }) => mesh), ...plain);
  current.content.position.copy(centre).multiplyScalar(-1);
  current.corners = outlinePoints(geometry, centre);
  applyLens(current);
};

/**
 * Points the camera through the lens and keeps the seams fine for it. Call
 * on a new lens or a resized view.
 */
export const applyLens = (current: Scene) => {
  fitCamera(current);
  fitLines(current);
};

/** Backs the camera off until the model's box fills the view. */
export const fitCamera = (current: Scene) => {
  const { camera } = current;
  const tanHalfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const distance = fitDistance(
    current.corners,
    current.rotation.pitch,
    tanHalfHeight * camera.aspect,
    tanHalfHeight,
  );
  // Zooming narrows the lens rather than moving in, so the camera never
  // ends up inside a long model; the pan slides it across the view.
  const visible = 2 * distance * tanHalfHeight;
  camera.position.set(
    current.lens.panX * visible,
    current.lens.panY * visible,
    distance,
  );
  camera.zoom = current.lens.zoom;
  camera.near = distance / 50;
  camera.far = distance * 4;
  camera.updateProjectionMatrix();
};

export const renderScene = (current: Scene) => {
  current.pivot.rotation.set(current.rotation.pitch, current.rotation.yaw, 0);
  current.renderer.render(current.scene, current.camera);
};

/** Lights, camera and an empty pivot around the given renderer. */
export const createScene = (renderer: THREE.WebGLRenderer): Scene => {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(18, 1, 1, 1000);
  const key = new THREE.DirectionalLight(0xffffff, 2.6);
  key.position.set(-1.2, 1.6, 1.4);
  scene.add(new THREE.AmbientLight(0xffffff, 1.1), key);
  const pivot = new THREE.Group();
  const content = new THREE.Group();
  pivot.add(content);
  scene.add(pivot);
  return {
    renderer,
    scene,
    camera,
    pivot,
    content,
    gradient: celRamp(),
    rotation: INITIAL_ROTATION,
    lens: INITIAL_LENS,
    tubes: [],
    corners: boxCorners(1, 1, 1),
  };
};

export const disposeScene = (current: Scene) => {
  disposeChildren(current.content);
  current.gradient.dispose();
  current.renderer.dispose();
};

/** A WebGL renderer, or undefined when the browser can't draw WebGL. */
export const createRenderer = () => {
  try {
    return new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return undefined;
  }
};

/**
 * One offscreen scene shared by every still, so a page of thumbnails holds a
 * single WebGL context instead of one per model.
 */
let stillScene: Scene | null | undefined;

const sharedStillScene = () => {
  if (stillScene === undefined) {
    const renderer = createRenderer();
    stillScene = renderer ? createScene(renderer) : null;
  }
  return stillScene;
};

/**
 * The model at its resting angle as a PNG data URL, `width` by `height` CSS
 * pixels at the given pixel ratio. Undefined when WebGL is unavailable.
 */
export const renderStill = (
  model: ModelSpec,
  colors: SceneColors,
  {
    width,
    height,
    pixelRatio,
  }: { width: number; height: number; pixelRatio: number },
) => {
  const current = sharedStillScene();
  if (!current) return undefined;
  current.renderer.setPixelRatio(pixelRatio);
  current.renderer.setSize(width, height, false);
  current.camera.aspect = width / height;
  current.rotation = INITIAL_ROTATION;
  fillContent(current, model, undefined, colors);
  renderScene(current);
  // Read back before anything else draws: the buffer isn't preserved.
  const url = current.renderer.domElement.toDataURL('image/png');
  disposeChildren(current.content);
  return url;
};
