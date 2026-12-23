import {
  TAU,
  circle,
  makePiece,
  notch,
  notchAlong,
  radiusOf,
  range,
  rect,
  ring,
} from './geometry';
import { circular, profileGore } from './profile';
import { domeProfile, meridian, sector } from './round';
import type {
  BuildInput,
  BuildResult,
  ModelLine,
  Piece,
  Polyline,
} from './types';

/** Narrower than this, the base ring is too thin to cut or hold its shape. */
export const MIN_RING_MM = 10;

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
 * One part of a flat ring: the whole ring with the head opening as a hole,
 * or an arc of it centred on straight up, so its arcs bow upwards. A sweep
 * short of a full turn, for a ring unrolled from a shallow cone, always has
 * straight sides to join, even in one part.
 */
export const ringPart = (
  outer: number,
  inner: number,
  parts: number,
  sweep = TAU,
) => {
  if (parts === 1 && sweep >= TAU) {
    const outerLoop = circle(outer);
    const innerLoop = circle(inner);
    return {
      outline: outerLoop,
      holes: [innerLoop],
      outerArc: [...outerLoop, outerLoop[0]],
      innerArc: [...innerLoop, innerLoop[0]],
      sides: [],
    };
  }
  const { outerArc, innerArc, outline } = sector(outer, inner, sweep / parts);
  return {
    outline,
    holes: [],
    outerArc,
    innerArc,
    sides: [
      [outerArc[outerArc.length - 1], innerArc[0]],
      [innerArc[innerArc.length - 1], outerArc[0]],
    ] as Array<Polyline>,
  };
};

const headOpeningError = (curl: boolean, clearOfRim: boolean) =>
  curl && clearOfRim
    ? {
        ok: false as const,
        field: 'curlDepth',
        message:
          'The rim curls in as far as the head opening. Make the curl depth smaller.',
      }
    : {
        ok: false as const,
        field: 'head',
        message:
          'The head opening is as wide as the cap. Make the cap wider or the head circumference smaller.',
      };

/**
 * A wearable dome: gores for the cap, rolled under at the rim when asked, a
 * flat ring closing the underside around the head opening, and a band to
 * grip the head.
 */
export const hatDome = (input: BuildInput): BuildResult => {
  const { circumference, height, gores, head, ease, ringParts } = input.dims;
  const { thicknessMm: thickness, seamMm } = input;
  const curl = Boolean(input.options.curl);
  const band = Boolean(input.options.band);
  const baseRadius = radiusOf(circumference);
  const {
    segments: cap,
    rimAngle,
    heightAt,
  } = domeProfile(baseRadius, height, input.choices?.profile === 'stretch');
  const curlDepth = curl ? input.dims.curlDepth : 0;
  const rolled = curl ? lip(baseRadius, rimAngle, curlDepth) : undefined;

  // The head opening measures the inside, against the head. A band sits in
  // the opening, so the opening clears the band's thickness.
  const headRadius = radiusOf(head + ease);
  const holeRadius = headRadius + (band ? thickness : 0);
  // A rolled rim ends flat, so the ring meets it end on. Without one the ring
  // closes the rim like an end cap: foam inside the wall, the rest under it.
  const ringOuter =
    rolled?.end ??
    (input.material.join === 'butt' ? baseRadius : baseRadius + thickness / 2);
  if (ringOuter - holeRadius < MIN_RING_MM)
    return headOpeningError(curl, baseRadius - holeRadius >= MIN_RING_MM);
  const ringY = -curlDepth;
  const bandDepth = band ? input.dims.bandDepth : 0;
  if (band && bandDepth >= heightAt(holeRadius) + curlDepth)
    return {
      ok: false,
      field: 'bandDepth',
      message:
        'The band rises higher than the cap is deep over your head. Make the band shallower or the cap taller.',
    };

  // Joins are numbered in the order they're made. The band goes in while the
  // ring is still flat and easy to reach.
  const order = [
    'seams',
    ...(ringParts > 1 ? ['ringParts'] : []),
    ...(band ? ['bandEnds', 'band'] : []),
    'ring',
  ];
  const join = (step: string) => order.indexOf(step) + 1;

  const gore = profileGore(
    rolled ? [...cap, rolled.segment] : cap,
    gores,
    thickness,
  );
  const { right, left, outline, length, joins, joinHalfWidths, widest } = gore;
  const capProfile = gore.profile;
  const bottomKeys = curl ? ['curlDepth'] : ['circumference'];
  const rim = joins.length - 1;
  const goreSeamKeys = curl
    ? ['seam', 'height', 'curlDepth']
    : ['seam', 'height'];
  const gorePiece = makePiece({
    id: 'A',
    name: 'Gore',
    cut: gores,
    outline,
    edges: [
      { keys: goreSeamKeys, points: right, join: join('seams') },
      { keys: goreSeamKeys, points: left, join: join('seams') },
      {
        keys: bottomKeys,
        points: [right[right.length - 1], left[0]],
        join: join('ring'),
      },
      // Where the cap turns under: the rim the maker measured around.
      ...(curl
        ? [
            {
              keys: ['circumference'],
              points: [
                [joinHalfWidths[rim], joins[rim]],
                [-joinHalfWidths[rim], joins[rim]],
              ] as Polyline,
            },
          ]
        : []),
    ],
    notches: [0.5, ...(curl ? [joins[rim] / length] : [])].flatMap(at => [
      notchAlong(right, at, outline),
      notchAlong(left, at, outline),
    ]),
    seamMm,
  });

  const part = ringPart(ringOuter, holeRadius, ringParts);
  const ringPiece = makePiece({
    id: 'B',
    name: ringParts > 1 ? 'Ring part' : 'Base ring',
    cut: ringParts,
    outline: part.outline,
    holes: part.holes,
    edges: [
      { keys: bottomKeys, points: part.outerArc, join: join('ring') },
      {
        keys: ['head'],
        points: part.innerArc,
        ...(band ? { join: join('band') } : {}),
      },
      ...part.sides.map(points => ({
        keys: ['ringParts'],
        points,
        join: join('ringParts'),
      })),
    ],
    notches: (ringParts > 1 ? [0.5] : [0, 0.25, 0.5, 0.75]).map(at =>
      notchAlong(part.outerArc, at, part.outline),
    ),
    seamMm,
    // Halfway across the ring at the top, clear of the opening.
    label: [0, -(ringOuter + holeRadius) / 2],
  });

  const bandWidth = TAU * (headRadius + thickness / 2);
  const bandOutline = rect(bandWidth, bandDepth);
  const [topLeft, topRight, bottomRight, bottomLeft] = bandOutline;
  const bandPiece: Array<Piece> = band
    ? [
        makePiece({
          id: 'C',
          name: 'Head band',
          cut: 1,
          outline: bandOutline,
          edges: [
            {
              keys: ['head'],
              points: [bottomRight, bottomLeft],
              join: join('band'),
            },
            {
              keys: ['bandDepth'],
              points: [bottomLeft, topLeft],
              join: join('bandEnds'),
            },
            {
              keys: ['bandDepth'],
              points: [topRight, bottomRight],
              join: join('bandEnds'),
            },
          ],
          notches: [0.25, 0.5, 0.75].map(at =>
            notch(bottomRight, bottomLeft, at, bandOutline),
          ),
          seamMm,
        }),
      ]
    : [];

  // The model from the band's top edge, down and out across the ring, then
  // up the inside of the cap to the top.
  const [capStartRadius] = capProfile[0];
  const profile = [
    ...(band ? [[holeRadius, ringY + bandDepth] as const] : []),
    [holeRadius, ringY] as const,
    [capStartRadius, ringY] as const,
    ...capProfile,
  ];
  const lines: Array<ModelLine> = [
    { keys: ['circumference'], points: ring(baseRadius, 0) },
    ...(curl
      ? [{ keys: ['curlDepth'], points: ring(capStartRadius, ringY) }]
      : []),
    { keys: ['head'], points: ring(holeRadius, ringY) },
    ...(ringParts > 1
      ? range(ringParts).map(index =>
          meridian(
            [
              [holeRadius, ringY],
              [capStartRadius, ringY],
            ],
            (TAU * (index + 0.5)) / ringParts,
            ['ringParts'],
          ),
        )
      : []),
    ...(band
      ? [
          { keys: ['bandDepth'], points: ring(holeRadius, ringY + bandDepth) },
          meridian(
            [
              [holeRadius, ringY],
              [holeRadius, ringY + bandDepth],
            ],
            0,
            ['bandDepth'],
          ),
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
