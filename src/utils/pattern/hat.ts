import {
  TAU,
  arc,
  arcSamples,
  makePiece,
  notchAlong,
  radiusOf,
  range,
  rect,
  ring,
} from './geometry';
import { circular, profileGore, type ProfileSegment } from './profile';
import { domeProfile, meridian } from './round';
import type {
  BuildInput,
  BuildResult,
  ModelLine,
  Piece,
  Polyline,
} from './types';

/** Narrower than this, the base ring is too thin to cut or hold its shape. */
export const MIN_RING_MM = 10;

/** How high the cap's inside is above its rim, at this distance from the axis. */
const capHeightAt = (
  baseRadius: number,
  height: number,
  stretch: boolean,
  radius: number,
) => {
  if (stretch)
    return height * Math.sqrt(Math.max(0, 1 - (radius / baseRadius) ** 2));
  const sphereRadius = (baseRadius ** 2 + height ** 2) / (2 * height);
  return height - sphereRadius + Math.sqrt(sphereRadius ** 2 - radius ** 2);
};

/**
 * The lip: the rim carried on under the cap in one arc, leaving the rim at
 * the cap's own angle and ending flat, pointing in, `depth` below the rim.
 */
const lip = (baseRadius: number, rimAngle: number, depth: number) => {
  const radius = depth / (1 + Math.cos(rimAngle));
  const centre = [
    baseRadius - radius * Math.sin(rimAngle),
    -radius * Math.cos(rimAngle),
  ] as const;
  return {
    segment: circular(centre, radius, rimAngle, Math.PI),
    end: centre[0],
  };
};

/**
 * One part of the flat base ring: the whole ring with the head opening as a
 * hole, or an arc of it centred on straight up, so its arcs bow upwards.
 */
const ringPart = (outer: number, inner: number, parts: number) => {
  if (parts === 1) {
    const circle = (radius: number) =>
      arc(radius, 0, TAU, arcSamples(radius, TAU)).slice(0, -1);
    const outerLoop = circle(outer);
    const innerLoop = circle(inner);
    return {
      outline: outerLoop,
      holes: [innerLoop],
      outerArc: [...outerLoop, outerLoop[0]],
      innerArc: [...innerLoop, innerLoop[0]],
      sides: [] as Array<Polyline>,
    };
  }
  const sweep = TAU / parts;
  const outerArc = arc(outer, -sweep / 2, sweep / 2, arcSamples(outer, sweep));
  const innerArc = arc(inner, sweep / 2, -sweep / 2, arcSamples(inner, sweep));
  return {
    outline: [...outerArc, ...innerArc],
    holes: [] as Array<Polyline>,
    outerArc,
    innerArc,
    sides: [
      [outerArc[outerArc.length - 1], innerArc[0]],
      [innerArc[innerArc.length - 1], outerArc[0]],
    ],
  };
};

/** Numbers joins in the order they're made, skipping the ones not needed. */
const joinNumbers = (needed: Record<string, boolean>) =>
  Object.entries(needed)
    .filter(([, on]) => on)
    .reduce<Record<string, number>>(
      (numbers, [key], index) => ({ ...numbers, [key]: index + 1 }),
      {},
    );

/**
 * A wearable dome: gores for the cap, rolled under at the rim when asked, a
 * flat ring closing the underside around the head opening, and a band to
 * grip the head.
 */
export const hatDome = (input: BuildInput): BuildResult => {
  const { circumference, height, gores, head, ease, ringParts } = input.dims;
  const curl = Boolean(input.options.curl);
  const band = Boolean(input.options.band);
  const stretch = input.choices?.profile === 'stretch';
  const thickness = input.thicknessMm;
  const baseRadius = radiusOf(circumference);
  const { segments: cap, rimAngle } = domeProfile(baseRadius, height, stretch);
  const curlDepth = curl ? input.dims.curlDepth : 0;
  const rolled = curl ? lip(baseRadius, rimAngle, curlDepth) : undefined;
  const segments: Array<ProfileSegment> = rolled
    ? [...cap, rolled.segment]
    : cap;

  // The head opening measures the inside, against the head. A band sits in
  // the opening, so the opening clears the band's thickness.
  const headRadius = radiusOf(head + ease);
  const holeRadius = headRadius + (band ? thickness : 0);
  // A rolled rim ends flat, so the ring meets it end on. Without one the ring
  // closes the rim like an end cap: foam inside the wall, the rest under it.
  const ringOuter = rolled
    ? rolled.end
    : input.material.join === 'butt'
      ? baseRadius
      : baseRadius + thickness / 2;
  if (ringOuter - holeRadius < MIN_RING_MM)
    return {
      ok: false,
      ...(curl && baseRadius - holeRadius >= MIN_RING_MM
        ? {
            field: 'curlDepth',
            message:
              'The rim curls in as far as the head opening. Make the curl depth smaller.',
          }
        : {
            field: 'head',
            message:
              'The head opening is as wide as the cap. Make the cap wider or the head circumference smaller.',
          }),
    };
  const ringY = -curlDepth;
  const bandDepth = band ? input.dims.bandDepth : 0;
  if (
    band &&
    bandDepth >=
      capHeightAt(baseRadius, height, stretch, holeRadius) + curlDepth
  )
    return {
      ok: false,
      field: 'bandDepth',
      message:
        'The band rises higher than the cap is deep over your head. Make the band shallower or the cap taller.',
    };

  const parts = ringParts;
  const join = joinNumbers({
    seams: true,
    ringParts: parts > 1,
    // The band goes in while the ring is still flat and easy to reach.
    bandEnds: band,
    band,
    ring: true,
  });

  const gore = profileGore(segments, gores, thickness);
  const { right, left, outline, length, joins, joinHalfWidths, widest } = gore;
  const bottomKeys = curl ? ['curlDepth'] : ['circumference'];
  const rimJoin = joins.length - 1;
  const goreSeamKeys = curl
    ? ['seam', 'height', 'curlDepth']
    : ['seam', 'height'];
  const gorePiece = makePiece({
    id: 'A',
    name: 'Gore',
    cut: gores,
    outline,
    edges: [
      { keys: goreSeamKeys, points: right, join: join.seams },
      { keys: goreSeamKeys, points: left, join: join.seams },
      {
        keys: bottomKeys,
        points: [right[right.length - 1], left[0]],
        join: join.ring,
      },
      // Where the cap turns under: the rim the maker measured around.
      ...(curl
        ? [
            {
              keys: ['circumference'],
              points: [
                [joinHalfWidths[rimJoin], joins[rimJoin]],
                [-joinHalfWidths[rimJoin], joins[rimJoin]],
              ] as Polyline,
            },
          ]
        : []),
    ],
    notches: [0.5, ...(curl ? [joins[rimJoin] / length] : [])].flatMap(at => [
      notchAlong(right, at, outline),
      notchAlong(left, at, outline),
    ]),
    seamMm: input.seamMm,
  });

  const part = ringPart(ringOuter, holeRadius, parts);
  const ringPiece = makePiece({
    id: 'B',
    name: parts > 1 ? 'Ring part' : 'Base ring',
    cut: parts,
    outline: part.outline,
    holes: part.holes,
    edges: [
      { keys: bottomKeys, points: part.outerArc, join: join.ring },
      {
        keys: ['head'],
        points: part.innerArc,
        ...(band ? { join: join.band } : {}),
      },
      ...part.sides.map(points => ({
        keys: ['ringParts'],
        points,
        join: join.ringParts,
      })),
    ],
    notches: (parts > 1 ? [0.5] : [0, 0.25, 0.5, 0.75]).map(at =>
      notchAlong(part.outerArc, at, part.outline),
    ),
    seamMm: input.seamMm,
    // Halfway across the ring at the top, clear of the opening.
    label: [0, -(ringOuter + holeRadius) / 2],
  });

  const bandWidth = TAU * (headRadius + thickness / 2);
  const bandPiece: Array<Piece> = band
    ? [
        makePiece({
          id: 'C',
          name: 'Head band',
          cut: 1,
          outline: rect(bandWidth, bandDepth),
          edges: [
            {
              keys: ['head'],
              points: [
                [bandWidth, bandDepth],
                [0, bandDepth],
              ],
              join: join.band,
            },
            {
              keys: ['bandDepth'],
              points: [
                [0, bandDepth],
                [0, 0],
              ],
              join: join.bandEnds,
            },
            {
              keys: ['bandDepth'],
              points: [
                [bandWidth, 0],
                [bandWidth, bandDepth],
              ],
              join: join.bandEnds,
            },
          ],
          notches: [0.25, 0.5, 0.75].map(at =>
            notchAlong(
              [
                [bandWidth, bandDepth],
                [0, bandDepth],
              ],
              at,
              rect(bandWidth, bandDepth),
            ),
          ),
          seamMm: input.seamMm,
        }),
      ]
    : [];

  // The model from the band's top edge, down and out across the ring, then
  // up the inside of the cap to the top.
  const capProfile = gore.profile;
  const [capStartRadius] = capProfile[0];
  const profile = [
    ...(band ? [[holeRadius, ringY + bandDepth] as const] : []),
    [holeRadius, ringY] as const,
    [capStartRadius, ringY] as const,
    ...capProfile,
  ];
  const radial = (angle: number, from: number, to: number, y: number) => ({
    keys: ['ringParts'],
    points: [from, to].map(
      radius =>
        [radius * Math.sin(angle), y, radius * Math.cos(angle)] as const,
    ),
  });
  const lines: Array<ModelLine> = [
    { keys: ['circumference'], points: ring(baseRadius, 0) },
    ...(curl
      ? [{ keys: ['curlDepth'], points: ring(capStartRadius, ringY) }]
      : []),
    { keys: ['head'], points: ring(holeRadius, ringY) },
    ...(parts > 1
      ? range(parts).map(index =>
          radial(
            (TAU * index) / parts + Math.PI / parts,
            holeRadius,
            capStartRadius,
            ringY,
          ),
        )
      : []),
    ...(band
      ? [
          { keys: ['bandDepth'], points: ring(holeRadius, ringY + bandDepth) },
          {
            keys: ['bandDepth'],
            points: [ringY, ringY + bandDepth].map(
              y => [0, y, holeRadius] as const,
            ),
          },
        ]
      : []),
    ...range(gores).map(index =>
      meridian(capProfile, (TAU * index) / gores, goreSeamKeys),
    ),
  ];

  return {
    ok: true,
    pattern: {
      pieces: [gorePiece, ringPiece, ...bandPiece],
      facts: [
        { label: 'Gore length', lengths: [length] },
        { label: 'Widest point', lengths: [widest] },
        { label: 'Ring width', lengths: [ringOuter - holeRadius] },
        { label: 'Head opening', lengths: [TAU * headRadius] },
      ],
      notes: [
        ...(curl
          ? [
              'Join the gores down to the rim notches first, then on round the curl.',
            ]
          : []),
        ...(band
          ? [
              'Close the head band into a loop, then join it into the head opening so it rises inside the cap.',
            ]
          : []),
      ],
      model: { kind: 'lathe', profile, lines },
    },
  };
};
