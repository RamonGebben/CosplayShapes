export type ShapeSlug =
  | 'cylinder'
  | 'angled-cylinder'
  | 'elbow'
  | 'curved-horn'
  | 'cone'
  | 'truncated-cone'
  | 'cone-hat'
  | 'curled-cone-hat'
  | 'bowed-cylinder'
  | 'dome'
  | 'pointed-dome'
  | 'hat-dome'
  | 'sphere'
  | 'ellipsoid'
  | 'capsule'
  | 'paraboloid-dish'
  | 'box'
  | 'pyramid'
  | 'prism'
  | 'tapered-prism'
  | 'bipyramid'
  | 'brilliant-cut'
  | 'crystal-point'
  | 'step-cut'
  | 'polyhedron-die';

export type ShapeTier = 'basic' | 'complex';

export type ShapeCategory =
  'tubes' | 'domes' | 'boxes' | 'bent-tubes' | 'shaped-domes' | 'faceted';

export interface LengthField {
  kind: 'length';
  key: string;
  label: string;
  /** Example value, in mm. */
  example: number;
  /** Which edges of the pattern and the model this measurement is. */
  edge: string;
  /** Set on a measurement around a circle, which the maker can also give across. */
  diameterLabel?: string;
  /** How to take the measurement, where the label alone is ambiguous. */
  hint?: string;
  /** The option that shows this field; while it's off the field isn't used. */
  when?: string;
  /**
   * While its option is off, the field follows another: its value, or the
   * radius of a round one. Turning the option on starts the field from that.
   * Kept as data, not a function, so shapes can be handed to client
   * components.
   */
  follows?: { key: string; as: 'same' | 'radius' };
  /**
   * The smallest length allowed, inclusive, such as 0 for room added to a
   * measurement. Without it a length must be more than 0.
   */
  min?: number;
  /** A how-to-measure guide shown just above the field. */
  help?: FieldHelp;
}

/** The how-to-measure guides a field can show: `die`, across faces or an edge. */
export type FieldHelp = 'die';

export interface CountField {
  kind: 'count';
  key: string;
  label: string;
  example: number;
  min: number;
  max: number;
  edge: string;
  hint: string;
  /** Shown after the input, for a count of something other than pieces. */
  unit?: string;
  /** Spoken unit name, when the visible one is a symbol. */
  unitName?: string;
  /** Only multiples of this are allowed. */
  step?: number;
  when?: string;
}

export type ShapeField = LengthField | CountField;

/** Which of a round field's two inputs, around (tape) or across (ruler). */
export type RoundMeasure = 'circumference' | 'diameter';

export interface ShapeOption {
  key: string;
  label: string;
  hint: string;
  example: boolean;
  /**
   * The value for a shared link that leaves it out because the option didn't
   * exist when the link was made. Defaults to the example.
   */
  linkDefault?: boolean;
  /** The option that shows this one; while that's off this one is off too. */
  when?: string;
}

/** A pick between a shape's ways of doing something, as a segmented control. */
export interface ShapeChoice {
  key: string;
  label: string;
  values: Array<{ value: string; label: string; hint: string }>;
  example: string;
  /** The option that shows this choice; while it's off the example is used. */
  when?: string;
}

export interface Shape {
  slug: ShapeSlug;
  name: string;
  category: ShapeCategory;
  /** What the example measurements make, so they read as an example. */
  example: string;
  /** What it makes and what to measure, shown above the settings. */
  intro: string;
  fields: Array<ShapeField>;
  options: Array<ShapeOption>;
  choices?: Array<ShapeChoice>;
  /**
   * What the maker measures and where the pattern is drawn. `around` (the
   * default): the body or form it goes round, drawn at the material's
   * middle. `outside`: the finished piece's outside, the material going
   * inwards, drawn at its middle. `faces`: the outside too, each piece its
   * face's outside with bevelled edges taking the material in.
   */
  measure?: ShapeMeasure;
}

export type ShapeMeasure = 'around' | 'outside' | 'faces';

const SLOPE_HINT = 'Straight up from the base, not along the slope.';

const goresField = (noun: string): CountField => ({
  kind: 'count',
  key: 'gores',
  label: 'Gores',
  example: 8,
  min: 3,
  max: 24,
  edge: 'seam',
  hint: `More gores make a rounder ${noun} with more seams.`,
});

const baseCircumference = (example: number): LengthField => ({
  kind: 'length',
  key: 'circumference',
  label: 'Base circumference',
  diameterLabel: 'Base diameter',
  example,
  edge: 'circumference',
});

const goresByFour = (noun: string): CountField => ({
  ...goresField(noun),
  min: 4,
  step: 4,
  hint: `A multiple of 4, so the gores mirror evenly. More make a rounder ${noun} with more seams.`,
});

const ovalSize = (
  width: number,
  depth: number,
  heightHint: string,
  height: number,
): Array<LengthField> => [
  {
    kind: 'length',
    key: 'width',
    label: 'Width',
    example: width,
    edge: 'width',
    hint: 'Side to side, across the widest part.',
  },
  {
    kind: 'length',
    key: 'depth',
    label: 'Depth',
    example: depth,
    edge: 'depth',
    hint: 'Front to back, across the widest part.',
  },
  {
    kind: 'length',
    key: 'height',
    label: 'Height',
    example: height,
    edge: 'height',
    hint: heightHint,
  },
];

const seamAtChoice: ShapeChoice = {
  key: 'seamAt',
  label: 'At the front',
  values: [
    {
      value: 'seam',
      label: 'Seam',
      hint: 'A seam runs down the middle of the front.',
    },
    {
      value: 'gore',
      label: 'Gore',
      hint: 'A whole gore sits across the middle of the front.',
    },
  ],
  example: 'seam',
};

const endsOption = (hint: string): ShapeOption => ({
  key: 'ends',
  label: 'Close the ends',
  hint,
  example: false,
});

const headFields: Array<LengthField> = [
  {
    kind: 'length',
    key: 'head',
    label: 'Head circumference',
    example: 570,
    edge: 'head',
    hint: 'Around your head where the hat sits, just above the ears.',
  },
  {
    kind: 'length',
    key: 'ease',
    label: 'Room for padding',
    example: 20,
    edge: 'head',
    hint: 'Added to your head size for padding, a wig or thick hair.',
    min: 0,
  },
];

/**
 * Wearing a shape as a helmet: an opening in its bottom for the head, shown
 * while the bottom is closed when the shape has an option for that.
 */
const helmetOption = (hint: string, when?: string): ShapeOption => ({
  key: 'helmet',
  label: 'Wear it as a helmet',
  hint,
  example: false,
  ...(when ? { when } : {}),
});

/**
 * The head fields for wearing a shape as a helmet: the hat's, shown by the
 * helmet option. The opening is pulled over the head, so it needs more room.
 */
const helmetFields: Array<LengthField> = headFields.map(field => ({
  ...field,
  when: 'helmet',
  ...(field.key === 'head'
    ? {
        hint: 'Around the widest part of your head, just above the eyebrows and ears.',
      }
    : {
        example: 50,
        hint: 'Added to your head size. The opening is round and a head is longer than it is wide, so allow more than for a hat to pull it over.',
      }),
}));

const brimFields: Array<ShapeField> = [
  {
    kind: 'length',
    key: 'brimWidth',
    label: 'Brim width',
    example: 150,
    edge: 'brimWidth',
    hint: 'From the crown out to the edge of the brim, along the brim.',
  },
  {
    kind: 'count',
    key: 'droop',
    label: 'Brim droop',
    example: 0,
    min: 0,
    max: 45,
    edge: 'droop',
    hint: 'How far the brim slopes down from flat: 0 keeps it flat, 10 to 20 gives a soft droop.',
    unit: '°',
    unitName: 'degrees',
  },
  {
    kind: 'count',
    key: 'brimParts',
    label: 'Brim parts',
    example: 1,
    min: 1,
    max: 8,
    edge: 'brimParts',
    hint: 'Cut the brim in parts to fit smaller sheets, such as foam floor mats.',
  },
];

const tabsOption: ShapeOption = {
  key: 'tabs',
  label: 'Add joining tabs',
  hint: 'A row of tabs round the bottom of the crown that fold out under the brim, to glue or stitch it on.',
  example: false,
};

export const SHAPES: Array<Shape> = [
  {
    slug: 'cylinder',
    name: 'Cylinder',
    category: 'tubes',
    example: 'Arm band',
    intro:
      'A straight tube from one rectangle: wrap it round and close the seam. Use it for arm bands, cuffs, belt loops and pipes. Measure around the arm or form it goes on, and how tall it should be.',
    fields: [
      {
        kind: 'length',
        key: 'circumference',
        label: 'Circumference',
        diameterLabel: 'Diameter',
        example: 280,
        edge: 'circumference',
      },
      {
        kind: 'length',
        key: 'height',
        label: 'Height',
        example: 60,
        edge: 'height',
      },
      ...helmetFields,
    ],
    options: [
      endsOption('Adds a round cap for each end.'),
      helmetOption(
        'Cuts an opening for your head in the bottom cap, for tin can heads and marshmallows.',
        'ends',
      ),
    ],
  },
  {
    slug: 'angled-cylinder',
    name: 'Angled cylinder',
    category: 'bent-tubes',
    example: 'Boot top',
    intro:
      'A tube cut off at a slant, so one side stands taller than the other. Use it for boot tops, slanted cuffs and pipes that meet a surface at an angle. Measure around, then the short and the tall side.',
    fields: [
      {
        kind: 'length',
        key: 'circumference',
        label: 'Circumference',
        diameterLabel: 'Diameter',
        example: 380,
        edge: 'circumference',
      },
      {
        kind: 'length',
        key: 'short',
        label: 'Short side',
        example: 120,
        edge: 'short',
        hint: 'Height where the top is lowest. The seam goes here.',
      },
      {
        kind: 'length',
        key: 'tall',
        label: 'Tall side',
        example: 180,
        edge: 'tall',
        hint: 'Height straight across from the short side, where the top is highest.',
      },
      ...helmetFields,
    ],
    options: [
      endsOption(
        'Adds a round cap for the bottom and an oval one for the top.',
      ),
      helmetOption(
        'Cuts an opening for your head in the round bottom cap.',
        'ends',
      ),
    ],
  },
  {
    slug: 'elbow',
    name: 'Elbow',
    category: 'bent-tubes',
    example: 'Steampunk pipe',
    intro:
      'A tube that bends, built from wedge-shaped sections like a lobster-back pipe. Use it for steampunk pipes, hoses, ducts and elbow joints. Set how far it bends and how wide the turn is; more sections make a smoother bend.',
    fields: [
      {
        kind: 'length',
        key: 'circumference',
        label: 'Circumference',
        diameterLabel: 'Diameter',
        example: 250,
        edge: 'circumference',
      },
      {
        kind: 'count',
        key: 'bend',
        label: 'Bend',
        example: 90,
        min: 10,
        max: 180,
        edge: 'bend',
        hint: '90 for a right-angle elbow, 180 to turn right back.',
        unit: '°',
        unitName: 'degrees',
      },
      {
        kind: 'length',
        key: 'radius',
        label: 'Bend radius',
        example: 120,
        edge: 'radius',
        hint: 'From the point the tube bends around to the middle of the tube.',
      },
      {
        kind: 'count',
        key: 'sections',
        label: 'Sections',
        example: 4,
        min: 2,
        max: 12,
        edge: 'joint',
        hint: 'More sections make a smoother bend with more joints.',
      },
    ],
    options: [],
  },
  {
    slug: 'curved-horn',
    name: 'Curved horn',
    category: 'bent-tubes',
    example: 'Demon horn',
    intro:
      'A horn that tapers to a point and curls as it goes, built from wedge-shaped sections. Use it for demon horns, ram horns and tusks. Measure around the base and the tip, the length along the curl, and how far it turns.',
    fields: [
      {
        kind: 'length',
        key: 'base',
        label: 'Base circumference',
        diameterLabel: 'Base diameter',
        example: 200,
        edge: 'base',
      },
      {
        kind: 'length',
        key: 'tip',
        label: 'Tip circumference',
        diameterLabel: 'Tip diameter',
        example: 20,
        edge: 'tip',
        hint: 'A few millimetres makes a sharp point that can still be cut.',
      },
      {
        kind: 'length',
        key: 'length',
        label: 'Length',
        example: 300,
        edge: 'length',
        hint: 'Along the middle of the curl, from base to tip.',
      },
      {
        kind: 'count',
        key: 'bend',
        label: 'Curl',
        example: 90,
        min: 10,
        max: 270,
        edge: 'bend',
        hint: 'How far the horn turns from base to tip: 90 curls it a quarter turn.',
        unit: '°',
        unitName: 'degrees',
      },
      {
        kind: 'count',
        key: 'sections',
        label: 'Sections',
        example: 6,
        min: 2,
        max: 16,
        edge: 'joint',
        hint: 'More sections make a smoother curl with more joints.',
      },
    ],
    options: [],
  },
  {
    slug: 'cone',
    name: 'Cone',
    category: 'tubes',
    example: 'Horn tip',
    intro:
      'A cone unrolls into one fan-shaped piece with a single seam. Use it for horns, spikes, claws and hat tips. Measure around the base and straight up to the tip; the arc and seam length are worked out for you.',
    fields: [
      {
        kind: 'length',
        key: 'circumference',
        label: 'Base circumference',
        diameterLabel: 'Base diameter',
        example: 220,
        edge: 'circumference',
      },
      {
        kind: 'length',
        key: 'height',
        label: 'Height',
        example: 150,
        edge: 'height',
        hint: SLOPE_HINT,
      },
      ...helmetFields,
    ],
    options: [
      endsOption('Adds a round cap for the base.'),
      helmetOption('Cuts an opening for your head in the base.', 'ends'),
    ],
  },
  {
    slug: 'truncated-cone',
    name: 'Truncated cone',
    category: 'tubes',
    example: 'Bracer',
    intro:
      "A cone with the tip cut off, wider at one end than the other. It's the shape behind most bracers, gauntlet cuffs and greaves: measure around the narrow end and the wide end, and the height between them.",
    fields: [
      {
        kind: 'length',
        key: 'top',
        label: 'Top circumference',
        diameterLabel: 'Top diameter',
        example: 260,
        edge: 'top',
      },
      {
        kind: 'length',
        key: 'bottom',
        label: 'Bottom circumference',
        diameterLabel: 'Bottom diameter',
        example: 320,
        edge: 'bottom',
      },
      {
        kind: 'length',
        key: 'height',
        label: 'Height',
        example: 180,
        edge: 'height',
        hint: SLOPE_HINT,
      },
      ...helmetFields,
    ],
    options: [
      endsOption('Adds a round cap for each end.'),
      helmetOption('Cuts an opening for your head in the bottom cap.', 'ends'),
    ],
  },
  {
    slug: 'cone-hat',
    name: 'Cone hat',
    category: 'tubes',
    example: 'Witch hat',
    intro:
      'A pointed hat you can wear: a cone, in one piece with one seam, that sits on your head, on a brim round the head opening. Use it for witch and wizard hats. Cut the brim in parts to fit smaller sheets, and let it droop for a softer look.',
    fields: [
      ...headFields,
      {
        kind: 'length',
        key: 'height',
        label: 'Crown height',
        example: 400,
        edge: 'height',
        hint: 'From the head opening straight up to the tip, not along the slope.',
      },
      ...brimFields,
    ],
    options: [tabsOption],
  },
  {
    slug: 'curled-cone-hat',
    name: 'Curled cone hat',
    category: 'bent-tubes',
    example: 'Crooked witch hat',
    intro:
      'A cone hat whose crown curls over as it rises, built from wedge-shaped sections like a curved horn, on a brim round the head opening. Use it for crooked witch hats and bent wizard hats. Set how long the crown is along the curl and how far it turns.',
    fields: [
      ...headFields,
      {
        kind: 'length',
        key: 'tip',
        label: 'Tip circumference',
        diameterLabel: 'Tip diameter',
        example: 10,
        edge: 'tip',
        hint: 'A few millimetres makes a sharp point that can still be cut.',
      },
      {
        kind: 'length',
        key: 'length',
        label: 'Crown length',
        example: 400,
        edge: 'length',
        hint: 'Along the middle of the curl, from the head opening to the tip.',
      },
      {
        kind: 'count',
        key: 'bend',
        label: 'Curl',
        example: 150,
        min: 10,
        max: 270,
        edge: 'bend',
        hint: 'How far the crown turns from the head to the tip: 90 bends the tip over sideways.',
        unit: '°',
        unitName: 'degrees',
      },
      {
        kind: 'count',
        key: 'sections',
        label: 'Sections',
        example: 5,
        min: 2,
        max: 16,
        edge: 'joint',
        hint: 'More sections make a smoother curl with more joints.',
      },
      ...brimFields,
    ],
    options: [tabsOption],
  },
  {
    slug: 'bowed-cylinder',
    name: 'Bowed cylinder',
    category: 'tubes',
    example: 'Barrel prop',
    intro:
      'A tube with curved sides, bowed out like a barrel or in like a chalice, built from staves that run top to bottom. Use it for barrels, kegs, tankards, goblets and pillars. Measure around the ends and the middle, and the height between the ends.',
    fields: [
      {
        kind: 'length',
        key: 'top',
        label: 'Top circumference',
        diameterLabel: 'Top diameter',
        example: 600,
        edge: 'top',
        hint: 'Around the top end. The bottom matches it unless you set the bottom apart.',
      },
      {
        kind: 'length',
        key: 'middle',
        label: 'Middle circumference',
        diameterLabel: 'Middle diameter',
        example: 720,
        edge: 'middle',
        hint: 'Around the middle, halfway up. More than the ends bows it out like a barrel, less bows it in like a chalice.',
      },
      {
        kind: 'length',
        key: 'height',
        label: 'Height',
        example: 300,
        edge: 'height',
        hint: 'From end to end, straight up, not over the curve.',
      },
      {
        ...goresField('tube'),
        label: 'Staves',
        hint: 'More staves make a rounder tube with more seams.',
      },
      {
        kind: 'length',
        key: 'bottom',
        label: 'Bottom circumference',
        diameterLabel: 'Bottom diameter',
        example: 600,
        edge: 'bottom',
        hint: 'Around the bottom. The middle stays halfway up.',
        when: 'setBottom',
        follows: { key: 'top', as: 'same' },
      },
    ],
    options: [
      {
        key: 'setBottom',
        label: 'Set the bottom apart',
        hint: 'Off, the bottom is as wide as the top.',
        example: false,
      },
      endsOption('Adds a round cap for each end.'),
    ],
  },
  {
    slug: 'dome',
    name: 'Dome',
    category: 'domes',
    example: 'Helmet crown',
    intro:
      'A rounded cap built from gores, the long pointed panels that meet at the top. Use it for helmet crowns, pauldrons, shield bosses and knee cops. It starts as half a ball; set your own height for a low cap or a tall, egg-shaped dome.',
    fields: [
      {
        kind: 'length',
        key: 'circumference',
        label: 'Base circumference',
        diameterLabel: 'Base diameter',
        example: 600,
        edge: 'circumference',
      },
      goresField('dome'),
      {
        kind: 'length',
        key: 'height',
        label: 'Height',
        example: 95,
        edge: 'height',
        hint: 'From the rim straight up to the top, not over the curve.',
        when: 'setHeight',
        follows: { key: 'circumference', as: 'radius' },
      },
    ],
    options: [
      {
        key: 'setHeight',
        label: 'Set the height',
        hint: 'Off, the dome is half a ball: as tall as half its diameter.',
        example: false,
        // Links from before this option always carried their own height.
        linkDefault: true,
      },
    ],
    choices: [
      {
        key: 'profile',
        label: 'Shape',
        values: [
          {
            value: 'slice',
            label: 'Slice',
            hint: 'A slice off a ball: a low dome leans in at the rim, like a helmet crown.',
          },
          {
            value: 'stretch',
            label: 'Stretch',
            hint: 'Half a ball stretched or squashed: the sides rise straight up from the rim, and a tall dome turns egg-shaped.',
          },
        ],
        example: 'slice',
        when: 'setHeight',
      },
    ],
  },
  {
    slug: 'pointed-dome',
    name: 'Pointed dome',
    category: 'shaped-domes',
    example: 'Pointed helmet',
    intro:
      'A dome whose gores meet in a point instead of a rounded top, like a gothic arch. Use it for pointed helmets, spires and turret roofs. Measure around the base and up to the point.',
    fields: [
      baseCircumference(600),
      {
        kind: 'length',
        key: 'height',
        label: 'Height',
        example: 160,
        edge: 'height',
        hint: 'From the rim straight up to the point: at least half the base diameter.',
      },
      goresField('dome'),
    ],
    options: [],
  },
  {
    slug: 'hat-dome',
    name: 'Hat dome',
    category: 'shaped-domes',
    example: 'Mushroom hat',
    intro:
      'A dome you can wear: a cap built from gores, closed underneath by a flat ring with an opening for your head. Use it for mushroom and toadstool hats, berets and acorn caps. Curl the rim under for a toadstool look, and add a band so it grips your head.',
    fields: [
      {
        ...baseCircumference(1260),
        label: 'Cap circumference',
        diameterLabel: 'Cap diameter',
        hint: 'Around the rim of the cap, its widest part.',
      },
      {
        kind: 'length',
        key: 'height',
        label: 'Height',
        example: 150,
        edge: 'height',
        hint: 'From the rim straight up to the top, not over the curve.',
      },
      goresField('cap'),
      ...headFields,
      {
        kind: 'count',
        key: 'ringParts',
        label: 'Ring parts',
        example: 1,
        min: 1,
        max: 8,
        edge: 'ringParts',
        hint: 'Cut the base ring in parts to fit smaller sheets, such as foam floor mats.',
      },
      {
        kind: 'length',
        key: 'curlDepth',
        label: 'Curl depth',
        example: 40,
        edge: 'curlDepth',
        hint: 'How far the rim rolls under, from the rim down to the ring.',
        when: 'curl',
      },
      {
        kind: 'length',
        key: 'bandDepth',
        label: 'Band depth',
        example: 40,
        edge: 'bandDepth',
        hint: 'How far the band rises inside the cap from the opening.',
        when: 'band',
      },
    ],
    options: [
      {
        key: 'curl',
        label: 'Curl the rim',
        hint: 'The rim rolls under the cap before the ring closes it, like a toadstool.',
        example: true,
      },
      {
        key: 'band',
        label: 'Add a head band',
        hint: 'A strip inside the opening that grips your head, so the cap sits steady.',
        example: true,
      },
    ],
    choices: [
      {
        key: 'profile',
        label: 'Shape',
        values: [
          {
            value: 'slice',
            label: 'Slice',
            hint: 'A slice off a ball: a low, wide cap, like most mushrooms.',
          },
          {
            value: 'stretch',
            label: 'Stretch',
            hint: 'Half a ball stretched or squashed: the sides drop straight down to the rim, like a button mushroom.',
          },
        ],
        example: 'slice',
      },
    ],
  },
  {
    slug: 'sphere',
    name: 'Sphere',
    category: 'domes',
    example: 'Orb',
    intro:
      'A full ball built from gores that meet at both poles. Use it for orbs, staff tops, lanterns and round props. All it needs is the circumference you want.',
    fields: [
      {
        kind: 'length',
        key: 'circumference',
        label: 'Circumference',
        diameterLabel: 'Diameter',
        example: 400,
        edge: 'circumference',
      },
      goresField('sphere'),
      ...helmetFields,
    ],
    options: [
      helmetOption(
        'Stops the gores short of the bottom, leaving an opening for your head, for eyeball and bobble heads.',
      ),
    ],
  },
  {
    slug: 'ellipsoid',
    name: 'Ellipsoid',
    category: 'domes',
    example: 'Oval orb',
    intro:
      'A ball stretched or squashed three ways, so it can be oval from above as well as from the side. Built from gores, for oval orbs, gems, pods and, cut open, helmet shells and armour cups that are longer front to back. Measure the outside of the finished piece.',
    fields: [
      ...ovalSize(150, 200, 'Top to bottom of the whole ellipsoid.', 150),
      {
        kind: 'length',
        key: 'cut',
        label: 'Cut height',
        example: 75,
        edge: 'cut',
        hint: 'How much to keep, from the top down. Half the height makes a dome.',
        when: 'open',
      },
      goresByFour('ellipsoid'),
      ...helmetFields,
    ],
    options: [
      {
        key: 'open',
        label: 'Cut it open',
        hint: 'Keep only the top, for a helmet shell or a cup.',
        example: false,
      },
      { ...endsOption('Adds a flat oval cap on the cut edge.'), when: 'open' },
      helmetOption(
        'Cuts an opening for your head in the cap, for rounded bobbleheads.',
        'ends',
      ),
    ],
    choices: [seamAtChoice],
    measure: 'outside',
  },
  {
    slug: 'capsule',
    name: 'Capsule',
    category: 'shaped-domes',
    example: 'Power cell',
    intro:
      'A tube with a rounded cap on each end, like a pill. Use it for vials, power cells, canisters and tanks. Measure around it and from end to end, caps included.',
    fields: [
      {
        kind: 'length',
        key: 'circumference',
        label: 'Circumference',
        diameterLabel: 'Diameter',
        example: 200,
        edge: 'circumference',
      },
      {
        kind: 'length',
        key: 'length',
        label: 'Length',
        example: 160,
        edge: 'length',
        hint: 'End to end, including both rounded ends.',
      },
      goresField('capsule'),
      ...helmetFields,
    ],
    options: [
      helmetOption(
        'Stops the gores short of the bottom end, leaving an opening for your head.',
      ),
    ],
  },
  {
    slug: 'paraboloid-dish',
    name: 'Paraboloid dish',
    category: 'shaped-domes',
    example: 'Breastplate cup',
    intro:
      'A deep, rounded bowl that narrows smoothly to its bottom, round or oval across the rim. Built from gores, for breastplate cups, dishes, nose cones and lamp shades. Measure the outside of the finished piece: across the rim both ways and how deep it is.',
    fields: [
      ...ovalSize(
        160,
        140,
        'From the rim straight down to the bottom of the dish.',
        70,
      ),
      goresByFour('dish'),
      ...helmetFields,
    ],
    options: [
      endsOption('Adds a flat oval cap across the rim.'),
      helmetOption('Cuts an opening for your head in the cap.', 'ends'),
    ],
    choices: [seamAtChoice],
    measure: 'outside',
  },
  {
    slug: 'box',
    name: 'Box',
    category: 'boxes',
    example: 'Belt pouch',
    intro:
      'A box that folds up from one flat net, with or without a lid. Use it for belt pouches, ammo boxes, armour plates and props. Enter the width, depth and height and the fold lines are marked for you.',
    fields: [
      {
        kind: 'length',
        key: 'width',
        label: 'Width',
        example: 120,
        edge: 'width',
      },
      {
        kind: 'length',
        key: 'depth',
        label: 'Depth',
        example: 50,
        edge: 'depth',
      },
      {
        kind: 'length',
        key: 'height',
        label: 'Height',
        example: 90,
        edge: 'height',
      },
      ...helmetFields,
    ],
    options: [
      {
        key: 'lid',
        label: 'Add a lid',
        hint: 'Leave off for an open-topped box.',
        example: true,
      },
      helmetOption(
        'Cuts an opening for your head in the bottom, for TV and box heads.',
      ),
    ],
  },
  {
    slug: 'pyramid',
    name: 'Pyramid',
    category: 'boxes',
    example: 'Shoulder spike',
    intro:
      'A pyramid on a square or rectangular base, with or without the base panel. Use it for shoulder spikes, studs and armour trim. Height goes straight up from the base, not along the sloping face.',
    fields: [
      {
        kind: 'length',
        key: 'width',
        label: 'Base width',
        example: 80,
        edge: 'width',
      },
      {
        kind: 'length',
        key: 'depth',
        label: 'Base depth',
        example: 80,
        edge: 'depth',
      },
      {
        kind: 'length',
        key: 'height',
        label: 'Height',
        example: 110,
        edge: 'height',
        hint: SLOPE_HINT,
      },
      ...helmetFields,
    ],
    options: [
      {
        key: 'base',
        label: 'Include the base',
        hint: 'Leave off when the pyramid sits on armour.',
        example: false,
      },
      helmetOption('Cuts an opening for your head in the base.', 'base'),
    ],
  },
  {
    slug: 'prism',
    name: 'Prism',
    category: 'boxes',
    example: 'Crystal',
    intro:
      'A straight column with flat faces: three sides for a triangle, six for a hexagon. Use it for crystals, gems, pillars and faceted handles. Set the number of sides, the width of one face and the length.',
    fields: [
      {
        kind: 'count',
        key: 'sides',
        label: 'Sides',
        example: 6,
        min: 3,
        max: 12,
        edge: 'seam',
        hint: 'Three for a triangular prism, six for a hexagonal one.',
      },
      {
        kind: 'length',
        key: 'face',
        label: 'Face width',
        example: 40,
        edge: 'face',
        hint: 'One flat side, from edge to edge.',
      },
      {
        kind: 'length',
        key: 'length',
        label: 'Length',
        example: 160,
        edge: 'length',
      },
      ...helmetFields,
    ],
    options: [
      endsOption('Adds a flat cap for each end.'),
      helmetOption(
        'Stands it on one end and cuts an opening for your head in that cap.',
        'ends',
      ),
    ],
  },
  {
    slug: 'tapered-prism',
    name: 'Tapered prism',
    category: 'faceted',
    example: 'Faceted bracer',
    intro:
      'A faceted column that narrows from one end to the other: a truncated cone with flat sides. Use it for faceted bracers, greaves and crystal shards. Six or eight sides read as armour; fewer look more angular.',
    fields: [
      {
        kind: 'count',
        key: 'sides',
        label: 'Sides',
        example: 8,
        min: 3,
        max: 12,
        edge: 'seam',
        hint: 'Six or eight read as faceted armour; fewer look more angular.',
      },
      {
        kind: 'length',
        key: 'top',
        label: 'Top face width',
        example: 32,
        edge: 'top',
        hint: 'One flat side at the top, from edge to edge.',
      },
      {
        kind: 'length',
        key: 'bottom',
        label: 'Bottom face width',
        example: 40,
        edge: 'bottom',
        hint: 'One flat side at the bottom, from edge to edge.',
      },
      {
        kind: 'length',
        key: 'height',
        label: 'Height',
        example: 180,
        edge: 'height',
        hint: SLOPE_HINT,
      },
      ...helmetFields,
    ],
    options: [
      endsOption('Adds a flat cap for each end.'),
      helmetOption('Cuts an opening for your head in the bottom cap.', 'ends'),
    ],
  },
  {
    slug: 'bipyramid',
    name: 'Bipyramid',
    category: 'faceted',
    example: 'Armour gem',
    intro:
      'Triangle facets rising to a point: a flat-backed gem for armour, or pointed at both ends for a floating crystal. Each facet is its own piece, with its bevel marked for foam. The same width and depth make a circular gem.',
    measure: 'faces',
    fields: [
      {
        kind: 'count',
        key: 'sides',
        label: 'Facets around',
        example: 8,
        min: 3,
        max: 16,
        edge: 'seam',
        hint: 'Six or eight read as a gem. More look rounder, with more pieces to cut.',
      },
      {
        kind: 'length',
        key: 'width',
        label: 'Width',
        example: 100,
        edge: 'width',
        hint: 'Side to side, across the widest part. The corners sit on an oval this wide.',
      },
      {
        kind: 'length',
        key: 'depth',
        label: 'Depth',
        example: 75,
        edge: 'depth',
        hint: 'Front to back, across the widest part. The corners sit on an oval this deep.',
      },
      {
        kind: 'length',
        key: 'height',
        label: 'Height',
        example: 30,
        edge: 'height',
        hint: 'From the widest part straight up to the point. With a flat back, that’s how far the gem stands off the armour.',
      },
      {
        kind: 'length',
        key: 'below',
        label: 'Bottom point height',
        example: 30,
        edge: 'below',
        hint: 'From the widest part straight down to the bottom point.',
        when: 'double',
        follows: { key: 'height', as: 'same' },
      },
    ],
    options: [
      {
        key: 'double',
        label: 'Point underneath too',
        hint: 'Leave off for a flat back that sits on armour. Turn on for a whole crystal, pointed at both ends.',
        example: false,
      },
    ],
  },
  {
    slug: 'brilliant-cut',
    name: 'Brilliant cut',
    category: 'faceted',
    example: 'Armour gem',
    intro:
      'A cut gem with a flat top: a ring of sloping facets down to its widest part, then a flat back for armour or a point underneath. Each facet is its own piece, with its bevel marked for foam. The same width and depth make a circular gem.',
    measure: 'faces',
    fields: [
      {
        kind: 'count',
        key: 'sides',
        label: 'Facets around',
        example: 8,
        min: 3,
        max: 16,
        edge: 'seam',
        hint: 'Eight reads as a cut gem. More look rounder, with more pieces to cut.',
      },
      {
        kind: 'length',
        key: 'width',
        label: 'Width',
        example: 100,
        edge: 'width',
        hint: 'Side to side, across the widest part. The corners sit on an oval this wide.',
      },
      {
        kind: 'length',
        key: 'depth',
        label: 'Depth',
        example: 75,
        edge: 'depth',
        hint: 'Front to back, across the widest part. The corners sit on an oval this deep.',
      },
      {
        kind: 'length',
        key: 'table',
        label: 'Flat top width',
        example: 55,
        edge: 'table',
        hint: 'The flat top, side to side. It keeps the gem’s shape, so an oval gem gets an oval top.',
      },
      {
        kind: 'length',
        key: 'height',
        label: 'Height',
        example: 20,
        edge: 'height',
        hint: 'From the widest part straight up to the flat top. With a flat back, that’s how far the gem stands off the armour.',
      },
      {
        kind: 'length',
        key: 'below',
        label: 'Bottom point height',
        example: 35,
        edge: 'below',
        hint: 'From the widest part straight down to the bottom point.',
        when: 'double',
      },
    ],
    options: [
      {
        key: 'double',
        label: 'Point underneath too',
        hint: 'Leave off for a flat back that sits on armour. Turn on for a whole stone with a point underneath.',
        example: false,
      },
    ],
  },
  {
    slug: 'crystal-point',
    name: 'Crystal point',
    category: 'faceted',
    example: 'Quartz crystal',
    intro:
      'A faceted crystal column ending in a pointed tip, flat at the bottom or pointed at both ends. Narrow it towards the tip for a shard. Each facet is its own piece, with its bevel marked for foam. Make several at different lengths for a cluster.',
    measure: 'faces',
    fields: [
      {
        kind: 'count',
        key: 'sides',
        label: 'Sides',
        example: 6,
        min: 3,
        max: 12,
        edge: 'seam',
        hint: 'Six for a quartz-style crystal. Fewer look sharper, more look rounder.',
      },
      {
        kind: 'length',
        key: 'width',
        label: 'Width',
        example: 50,
        edge: 'width',
        hint: 'Side to side, across the bottom of the column. The corners sit on an oval this wide.',
      },
      {
        kind: 'length',
        key: 'depth',
        label: 'Depth',
        example: 50,
        edge: 'depth',
        hint: 'Front to back, across the bottom of the column. The corners sit on an oval this deep.',
      },
      {
        kind: 'length',
        key: 'length',
        label: 'Column length',
        example: 120,
        edge: 'length',
        hint: 'Along the straight sides, from the bottom to where the tip starts.',
      },
      {
        kind: 'length',
        key: 'tip',
        label: 'Tip length',
        example: 35,
        edge: 'tip',
        hint: 'From where the tip starts straight up to its point.',
      },
      {
        kind: 'length',
        key: 'topWidth',
        label: 'Width under the tip',
        example: 35,
        edge: 'topWidth',
        hint: 'Side to side, where the column meets the tip. Its depth keeps the same shape.',
        when: 'taper',
        follows: { key: 'width', as: 'same' },
      },
      {
        kind: 'length',
        key: 'bottomTip',
        label: 'Bottom tip length',
        example: 25,
        edge: 'bottomTip',
        hint: 'From the bottom of the column straight down to the bottom point.',
        when: 'double',
        follows: { key: 'tip', as: 'same' },
      },
    ],
    options: [
      {
        key: 'taper',
        label: 'Narrow towards the tip',
        hint: 'Tapers the column for a shard. Leave off for straight sides.',
        example: false,
      },
      {
        key: 'double',
        label: 'Point at both ends',
        hint: 'Leave off for a flat bottom that stands up or glues into a cluster.',
        example: false,
      },
    ],
  },
  {
    slug: 'step-cut',
    name: 'Step cut',
    category: 'faceted',
    example: 'Emerald gem',
    intro:
      'A rectangular gem that rises in steps to a flat top, like an emerald. Clip the corners for an emerald-cut octagon. Flat back for armour, or steps down underneath too. Each facet is its own piece, with its bevel marked for foam.',
    measure: 'faces',
    fields: [
      {
        kind: 'count',
        key: 'steps',
        label: 'Steps',
        example: 2,
        min: 1,
        max: 3,
        edge: 'height',
        hint: 'How many rings of facets rise to the flat top. More look more like a cut stone.',
      },
      {
        kind: 'length',
        key: 'width',
        label: 'Width',
        example: 80,
        edge: 'width',
        hint: 'Side to side, across the widest part.',
      },
      {
        kind: 'length',
        key: 'depth',
        label: 'Depth',
        example: 60,
        edge: 'depth',
        hint: 'Front to back, across the widest part.',
      },
      {
        kind: 'length',
        key: 'table',
        label: 'Flat top width',
        example: 50,
        edge: 'table',
        hint: 'The flat top, side to side. It is set in the same distance on every side.',
      },
      {
        kind: 'length',
        key: 'height',
        label: 'Height',
        example: 20,
        edge: 'height',
        hint: 'From the widest part straight up to the flat top.',
      },
      {
        kind: 'length',
        key: 'corner',
        label: 'Corner size',
        example: 12,
        edge: 'corner',
        hint: 'How far each clipped corner cuts back along the sides.',
        when: 'clipped',
      },
      {
        kind: 'length',
        key: 'below',
        label: 'Bottom height',
        example: 30,
        edge: 'below',
        hint: 'From the widest part straight down to the flat bottom.',
        when: 'double',
      },
    ],
    options: [
      {
        key: 'clipped',
        label: 'Clip the corners',
        hint: 'Cuts each corner off for an emerald-cut octagon. Leave off for a sharp rectangle.',
        example: true,
      },
      {
        key: 'double',
        label: 'Steps underneath too',
        hint: 'Leave off for a flat back that sits on armour. Turn on for a whole stone that steps down to a small flat bottom.',
        example: false,
      },
    ],
  },
  {
    slug: 'polyhedron-die',
    name: 'Polyhedron die',
    category: 'faceted',
    example: 'D20 die prop',
    intro:
      'A die with matching faces all round: 10 kites like a D10, 12 five-sided faces like a D12, or 20 triangles like a D20. Use it for giant dice, lanterns and magic orbs. Foam gets a piece for each face with its bevel marked; card folds up from one net.',
    measure: 'faces',
    fields: [
      {
        kind: 'length',
        key: 'size',
        label: 'Size',
        example: 150,
        edge: 'size',
        help: 'die',
        hint: 'Across faces, as a die sits on the table, or along one edge: pick which below.',
      },
    ],
    choices: [
      {
        key: 'faces',
        label: 'Faces',
        values: [
          {
            value: '10',
            label: '10',
            hint: 'Ten kite-shaped faces, like a D10.',
          },
          {
            value: '12',
            label: '12',
            hint: 'Twelve five-sided faces, like a D12.',
          },
          {
            value: '20',
            label: '20',
            hint: 'Twenty triangles, like a D20.',
          },
        ],
        example: '20',
      },
      {
        key: 'measure',
        label: 'Measure',
        values: [
          {
            value: 'across',
            label: 'Across',
            hint: 'The size is across faces: from one flat face to the face opposite.',
          },
          {
            value: 'edge',
            label: 'Edge',
            hint: 'The size is the edge length: along one side of a face, a long one on a D10.',
          },
        ],
        example: 'across',
      },
    ],
    options: [
      {
        key: 'open',
        label: 'Leave a face open',
        hint: 'Leaves out the bottom face, for a lantern or a light inside.',
        example: false,
      },
      {
        key: 'numbers',
        label: 'Number the faces',
        hint: 'Marks the faces as on a die, 0 to 9 on a D10 and from 1 up on the others, with opposite faces always adding up to the same.',
        example: false,
      },
    ],
  },
];

export interface Category {
  id: ShapeCategory;
  name: string;
  shapes: Array<Shape>;
}

export interface Tier {
  id: ShapeTier;
  name: string;
  /** What sets this tier apart, so a first-time maker knows where to start. */
  summary: string;
  categories: Array<Category>;
}

const categoryOf = (id: ShapeCategory, name: string): Category => ({
  id,
  name,
  shapes: SHAPES.filter(shape => shape.category === id),
});

/** Every shape, basic first, each tier split into the categories makers browse. */
export const TIERS: Array<Tier> = [
  {
    id: 'basic',
    name: 'Basic shapes',
    summary: 'Straight seams and simple curves. Start here.',
    categories: [
      categoryOf('tubes', 'Tubes and cones'),
      categoryOf('domes', 'Domes and spheres'),
      categoryOf('boxes', 'Boxes and prisms'),
    ],
  },
  {
    id: 'complex',
    name: 'Complex shapes',
    summary: 'Angled tops, bends, tapers and shaped curves.',
    categories: [
      categoryOf('bent-tubes', 'Angled and bent tubes'),
      categoryOf('shaped-domes', 'Shaped domes and capsules'),
      categoryOf('faceted', 'Faceted'),
    ],
  },
];

export const isShapeSlug = (value: string): value is ShapeSlug =>
  SHAPES.some(shape => shape.slug === value);

export const getShape = (slug: ShapeSlug) =>
  SHAPES.find(shape => shape.slug === slug) ?? SHAPES[0];

export const getExampleDims = (shape: Shape) =>
  Object.fromEntries(shape.fields.map(field => [field.key, field.example]));

export const getExampleOptions = (shape: Shape) =>
  Object.fromEntries(shape.options.map(option => [option.key, option.example]));

export const getExampleChoices = (shape: Shape) =>
  Object.fromEntries(
    (shape.choices ?? []).map(choice => [choice.key, choice.example]),
  );

/** Whether a field or choice is in use: always, or while its option is on. */
export const isShown = (
  item: { when?: string },
  options: Record<string, boolean>,
) => item.when === undefined || Boolean(options[item.when]);

/** A length around a circle, which the maker can also give across. */
export type RoundField = LengthField & { diameterLabel: string };

export const isRoundField = (field: ShapeField): field is RoundField =>
  field.kind === 'length' && field.diameterLabel !== undefined;

export const hasRoundFields = (shape: Shape) => shape.fields.some(isRoundField);

/** What a hidden field follows from the other measurements, in mm. */
export const followedValue = (
  field: ShapeField,
  mm: Record<string, number>,
) => {
  if (field.kind !== 'length' || !field.follows) return undefined;
  const value = mm[field.follows.key];
  return field.follows.as === 'radius' ? value / (2 * Math.PI) : value;
};

/**
 * The measurements a shape is built from: what was read for each field in
 * use, and for a hidden one the value it follows or else its example.
 */
export const resolveDims = (
  shape: Shape,
  read: Record<string, number>,
  options: Record<string, boolean>,
) => {
  const examples = getExampleDims(shape);
  return Object.fromEntries(
    shape.fields.map(field => {
      if (isShown(field, options)) return [field.key, read[field.key]];
      const follows = followedValue(field, read);
      if (follows !== undefined) return [field.key, follows];
      return [field.key, examples[field.key]];
    }),
  );
};

/**
 * The options a shape is built with: off while the option showing it is,
 * all the way up, so a helmet under the ends under cutting it open is off
 * while the shape isn't cut open.
 */
export const resolveOptions = (
  shape: Shape,
  options: Record<string, boolean>,
): Record<string, boolean> => {
  const isOn = (key: string): boolean => {
    const when = shape.options.find(option => option.key === key)?.when;
    return Boolean(options[key]) && (when === undefined || isOn(when));
  };
  return Object.fromEntries(
    shape.options.map(option => [option.key, isOn(option.key)]),
  );
};

/** The choices a shape is built with: the example for a hidden one. */
export const resolveChoices = (
  shape: Shape,
  choices: Record<string, string>,
  options: Record<string, boolean>,
) =>
  Object.fromEntries(
    (shape.choices ?? []).map(choice => [
      choice.key,
      isShown(choice, options)
        ? (choices[choice.key] ?? choice.example)
        : choice.example,
    ]),
  );
