import {
  MAX_DRAWN_MM,
  TAU,
  degrees,
  letter,
  makePiece,
  notchAlong,
  radiusOf,
  range,
  ring,
  tabRow,
} from './geometry';
import { ringPart } from './hat';
import {
  QUARTERS,
  TOO_LOW,
  isTabbed,
  meridian,
  sector,
  wallOffset,
} from './round';
import { HORN_NOTE, hornParts } from './tube';
import type { BuildInput, BuildResult, Fact, ModelLine, Piece } from './types';

type Vertex = readonly [number, number, number];

/** About this far apart, the joining tabs fold round the crown without crowding. */
const TAB_SPAN_MM = 36;

/** How deep the joining tabs are, unless the brim is too narrow to hide them. */
const TAB_DEPTH_MM = 12;

/** Around the solid model's brim, matching the horn's rings. */
const AROUND = 64;

/** Whether the brim has straight edges to join: in parts, or sloping down. */
const brimHasSides = (input: BuildInput) =>
  input.dims.brimParts > 1 || input.dims.droop > 0;

/** Tabs no deeper than half the brim, so they stay hidden under it. */
const tabDepth = (input: BuildInput) =>
  Math.min(TAB_DEPTH_MM, input.dims.brimWidth / 2);

/**
 * Where the crown's bottom edge is notched, from its seam: wherever the brim
 * has a notch or a seam between parts, so every one of them meets a mark
 * once the crown's seam sits on one of the brim's.
 */
const crownNotches = (input: BuildInput) => {
  const { brimParts: parts } = input.dims;
  if (parts === 1) return QUARTERS;
  return range(2 * parts - 1).map(index => (index + 1) / (2 * parts));
};

interface Brim {
  pieces: Array<Piece>;
  /** The brim's edge on the model, out from the axis and down from the crown. */
  radius: number;
  drop: number;
  lines: Array<ModelLine>;
  facts: Array<Fact>;
  notes: Array<string>;
}

/**
 * The brim: a flat ring round the head opening, or the shallow cone it
 * unrolls from when it droops, cut in parts to fit smaller sheets.
 */
const brim = (
  input: BuildInput,
  headRadius: number,
  joins: { parts: number; crown: number },
  id: string,
): Brim => {
  const { brimWidth: width, droop, brimParts: parts } = input.dims;
  const slope = (droop * Math.PI) / 180;
  // A brim sloping down is a cone around the head, so it unrolls to a ring
  // with a wider centre and a gap: closing the gap is what tips it down.
  const inner = headRadius / Math.cos(slope);
  const outer = inner + width;
  const part = ringPart(outer, inner, parts, TAU * Math.cos(slope));
  const sides = brimHasSides(input);
  const piece = makePiece({
    id,
    name: parts > 1 ? 'Brim part' : 'Brim',
    cut: parts,
    outline: part.outline,
    holes: part.holes,
    edges: [
      { keys: ['brimWidth', 'droop'], points: part.outerArc },
      { keys: ['head'], points: part.innerArc, join: joins.crown },
      ...part.sides.map(points => ({
        keys: ['brimParts'],
        points,
        join: joins.parts,
      })),
    ],
    notches: (parts > 1 ? [0.5] : [0, ...QUARTERS]).map(at =>
      notchAlong(part.innerArc, at, part.outline),
    ),
    tabs: sides && isTabbed(input) ? [part.outerArc.length - 1] : [],
    seamMm: input.seamMm,
    label: [0, -(outer + inner) / 2],
  });
  const radius = headRadius + width * Math.cos(slope);
  const drop = width * Math.sin(slope);
  const across: Array<readonly [number, number]> = [
    [headRadius, 0],
    [radius, -drop],
  ];
  const seamNote =
    parts > 1
      ? `Join the brim parts into a ring along their straight edges${droop > 0 ? '; the ring slopes down as it closes' : ''}.`
      : "Close the brim's seam. Closing the gap is what slopes the brim down.";
  return {
    pieces: [piece],
    radius,
    drop,
    lines: [
      { keys: ['head'], points: ring(headRadius, 0) },
      { keys: ['brimWidth', 'droop'], points: ring(radius, -drop) },
      ...(sides
        ? range(parts).map(index =>
            meridian(across, Math.PI + (TAU * index) / parts, ['brimParts']),
          )
        : []),
    ],
    facts: [{ label: 'Brim across', lengths: [radius * 2] }],
    notes: sides ? [seamNote] : [],
  };
};

const TABS_NOTE =
  'Push the tabs round the bottom of the crown down through the head opening, fold them out flat and glue or stitch them under the brim.';

/**
 * A cone hat: the cone, in one piece with one seam, sized to sit on the
 * head, on a brim round the head opening.
 */
export const coneHat = (input: BuildInput): BuildResult => {
  const { head, ease, height } = input.dims;
  const tabs = Boolean(input.options.tabs);
  const headRadius = radiusOf(head + ease);
  // The crown measures the inside, against the head; the pattern is drawn
  // at mid-thickness, as the cone's is.
  const midRadius =
    headRadius + wallOffset(input, Math.hypot(headRadius, height), height);
  const midHeight = (midRadius * height) / headRadius;
  const slant = Math.hypot(midRadius, midHeight);
  if (slant > MAX_DRAWN_MM) return TOO_LOW;
  const sweep = (TAU * midRadius) / slant;
  const sides = brimHasSides(input);
  const joins = { seams: 1, parts: 2, crown: sides ? 3 : 2 };
  const { outerArc, outline } = sector(slant, 0, sweep);
  const crown = makePiece({
    id: 'A',
    name: 'Crown',
    cut: 1,
    outline,
    edges: [
      { keys: ['head'], points: outerArc, join: joins.crown },
      {
        keys: ['height', 'seam'],
        points: [outerArc[outerArc.length - 1], [0, 0]],
        join: joins.seams,
      },
      {
        keys: ['height', 'seam'],
        points: [[0, 0], outerArc[0]],
        join: joins.seams,
      },
    ],
    notches: crownNotches(input).map(at => notchAlong(outerArc, at, outline)),
    tabs: isTabbed(input) ? [outerArc.length - 1] : [],
    tabSpans: tabs ? tabRow(outline, 0, outerArc.length - 1, TAB_SPAN_MM) : [],
    tabSpanDepth: tabs ? tabDepth(input) : undefined,
    seamMm: input.seamMm,
  });
  const brimPart = brim(input, headRadius, joins, 'B');
  const crownProfile: Array<readonly [number, number]> = [
    [headRadius, 0],
    [0, height],
  ];
  return {
    ok: true,
    pattern: {
      pieces: [crown, ...brimPart.pieces],
      facts: [
        { label: 'Crown seam', lengths: [slant] },
        { label: 'Crown arc angle', degrees: degrees(sweep) },
        { label: 'Head opening', lengths: [TAU * headRadius] },
        ...brimPart.facts,
      ],
      notes: [...brimPart.notes, ...(tabs ? [TABS_NOTE] : [])],
      model: {
        kind: 'lathe',
        profile: [[brimPart.radius, -brimPart.drop], ...crownProfile],
        lines: [
          ...brimPart.lines,
          meridian(crownProfile, Math.PI, ['height', 'seam']),
        ],
      },
    },
  };
};

/** A ring of the solid model around the axis, at this radius and height. */
const flatRing = (radius: number, y: number): Array<Vertex> =>
  range(AROUND).map(index => {
    const angle = (TAU * index) / AROUND;
    return [radius * Math.sin(angle), y, radius * Math.cos(angle)] as const;
  });

/**
 * A cone hat whose crown curls over as it rises, built from the curved
 * horn's sections, on the same brim.
 */
export const curledConeHat = (input: BuildInput): BuildResult => {
  const { head, ease, tip, length, bend, sections } = input.dims;
  const tabs = Boolean(input.options.tabs);
  const headRadius = radiusOf(head + ease);
  const sides = brimHasSides(input);
  // The horn takes joins 1 to 2 × sections − 1: its seams, then its joints.
  const parts = 2 * sections;
  const joins = { parts, crown: sides ? parts + 1 : parts };
  const horn = hornParts(
    input,
    { base: head + ease, tip, length, bend, sections },
    {
      key: 'head',
      join: joins.crown,
      ...(tabs
        ? { tabSpanMm: TAB_SPAN_MM, tabSpanDepth: tabDepth(input) }
        : {}),
      baseNotches: crownNotches(input),
      tipMessage:
        'The tip has to be narrower than the head opening. Make the tip smaller.',
      noun: 'crown',
    },
  );
  if (!horn.ok) return horn;
  const brimPart = brim(input, headRadius, joins, letter(sections));
  // Curled past about half a turn, the crown comes back down; it can't pass
  // through the brim or into the head opening on its way.
  const brimAt = (out: number) =>
    out <= headRadius
      ? 0
      : (-brimPart.drop * (out - headRadius)) / (brimPart.radius - headRadius);
  const throughBrim = horn.vertices.some(
    ([x, y, z]) =>
      Math.hypot(x, z) < brimPart.radius && y < brimAt(Math.hypot(x, z)) - 1e-6,
  );
  if (throughBrim)
    return {
      ok: false,
      field: 'bend',
      message:
        'The curl brings the tip back down through the brim. Curl it less.',
    };
  // The brim as two rings after the crown's, joined by quads that face up.
  const first = horn.vertices.length;
  const vertices = [
    ...horn.vertices,
    ...flatRing(headRadius, 0),
    ...flatRing(brimPart.radius, -brimPart.drop),
  ];
  const brimFaces = range(AROUND).map(index => {
    const next = (index + 1) % AROUND;
    return [
      first + index,
      first + AROUND + index,
      first + AROUND + next,
      first + next,
    ];
  });
  return {
    ok: true,
    pattern: {
      pieces: [...horn.pieces, ...brimPart.pieces],
      facts: [
        ...horn.facts,
        { label: 'Head opening', lengths: [TAU * headRadius] },
        ...brimPart.facts,
      ],
      notes: [HORN_NOTE, ...brimPart.notes, ...(tabs ? [TABS_NOTE] : [])],
      model: {
        kind: 'solid',
        vertices,
        faces: [...horn.faces, ...brimFaces],
        lines: [...horn.lines, ...brimPart.lines],
      },
    },
  };
};
