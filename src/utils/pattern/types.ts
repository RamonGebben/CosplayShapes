import type { Material } from '~/utils/materials';

/** A point on the pattern in millimetres, y pointing down as on paper. */
export type Point = readonly [number, number];

export type Polyline = Array<Point>;

/** A stretch of a piece's outline that matches a measurement the maker typed. */
export interface PatternEdge {
  keys: Array<string>;
  points: Polyline;
  /**
   * Which join this edge is part of. Every edge with the same number, on
   * this piece or another, is glued or stitched to it.
   */
  join?: number;
  /**
   * This edge meets every other edge of its join, and they meet only it:
   * a cap that closes several gores at once.
   */
  hub?: boolean;
  /**
   * How far to tilt the knife from straight down along this edge, in
   * degrees, so it meets its partner's bevel in a crisp corner. Positive
   * slopes in under the face, where the faces fold outwards; negative
   * slopes out past the cut line, where they fold inwards. Set for foam
   * and Worbla on faceted shapes.
   */
  bevel?: number;
}

/** An opening cut out of a piece, such as a hat's head hole. */
export interface Hole {
  /** The finished edge of the opening. */
  outline: Polyline;
  /** Where the knife goes: inside the outline by the seam allowance. */
  cutLine: Polyline;
}

export interface Piece {
  id: string;
  name: string;
  /** How many of this piece to cut. */
  cut: number;
  /** How many of those are cut with the pattern turned over, as mirror images. */
  flipped?: number;
  /** The finished edge: where foam butts, fabric is stitched, card is folded. */
  outline: Polyline;
  /** Where the knife goes: the outline plus tabs and seam allowance. */
  cutLine: Polyline;
  /** Openings inside the outline; drawn with the outline, filled even-odd. */
  holes: Array<Hole>;
  /** True when a seam allowance puts the stitch line inside the cut line. */
  stitch: boolean;
  edges: Array<PatternEdge>;
  folds: Array<Polyline>;
  notches: Array<Polyline>;
  label: Point;
  /**
   * Guide text marked on a face of the piece, such as a die's numbers:
   * centred on `at`, `size` mm tall. Drawn faintly, under the lines.
   */
  faceMarks?: Array<FaceMark>;
}

export interface FaceMark {
  text: string;
  at: Point;
  size: number;
}

/** A fact about the pattern for the readout: lengths in mm, or an angle. */
export interface Fact {
  label: string;
  lengths?: Array<number>;
  degrees?: number;
}

export interface ModelLine {
  keys: Array<string>;
  points: Array<readonly [number, number, number]>;
}

/** The finished 3D form, in millimetres, y up. */
export type ModelSpec =
  | {
      kind: 'lathe';
      /** [radius, height] pairs from the bottom up. */
      profile: Array<readonly [number, number]>;
      lines: Array<ModelLine>;
    }
  | {
      /**
       * A smooth surface as rings of points, each ring the same length and
       * running so its faces wind outwards.
       */
      kind: 'surface';
      rows: Array<Array<readonly [number, number, number]>>;
      /** Close the last ring with a flat cap. */
      capped: boolean;
      /** The radius of a round opening in the middle of that cap. */
      capHole?: number;
      lines: Array<ModelLine>;
    }
  | {
      kind: 'solid';
      vertices: Array<readonly [number, number, number]>;
      faces: Array<Array<number>>;
      lines: Array<ModelLine>;
    };

export interface Pattern {
  pieces: Array<Piece>;
  facts: Array<Fact>;
  /** How to assemble, when the material or thickness needs explaining. */
  notes: Array<string>;
  model: ModelSpec;
}

export interface BuildInput {
  dims: Record<string, number>;
  options: Record<string, boolean>;
  /** Picks between a shape's ways of doing something, keyed like options. */
  choices?: Record<string, string>;
  material: Material;
  /** Material thickness to compensate for, 0 when compensation is off. */
  thicknessMm: number;
  /** Seam allowance, 0 when it is off. */
  seamMm: number;
}

export type BuildResult =
  | { ok: true; pattern: Pattern }
  | { ok: false; field?: string; message: string };
