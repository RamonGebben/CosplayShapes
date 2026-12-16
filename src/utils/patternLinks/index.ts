/**
 * The share-link query as public Markdown, so AI assistants and other tools
 * can write links that open a pattern already set up. Built from the shape
 * definitions, so every key, range and default here is the one the
 * generator reads.
 */
import { patternSlugs } from '~/utils/copy';
import { PAPERS } from '~/utils/layout';
import {
  MATERIALS,
  SEAM_RANGE_MM,
  THICKNESS_RANGE_MM,
} from '~/utils/materials';
import { EMBED_GUIDE_PATH, SITE, patternPath, shapePath } from '~/utils/seo';
import {
  SHAPES,
  isRoundField,
  isShown,
  type Shape,
  type ShapeChoice,
  type ShapeField,
  type ShapeOption,
} from '~/utils/shapes';
import { toInputValue, toUnit, UNITS } from '~/utils/units';

const code = (value: string) => `\`${value}\``;

const orList = (values: Array<string>) =>
  values.length <= 1
    ? values.join('')
    : `${values.slice(0, -1).join(', ')} or ${values.at(-1)}`;

const flag = (value: boolean) => (value ? '1' : '0');

const row = (cells: Array<string>) => `| ${cells.join(' | ')} |`;

const table = (head: Array<string>, rows: Array<Array<string>>) => [
  row(head),
  row(head.map(() => '---')),
  ...rows.map(row),
];

/** An option's value when a link leaves it out. */
const linkDefault = (option: ShapeOption) =>
  option.linkDefault ?? option.example;

/** The options a link starts with before it sets any. */
const linkDefaults = (shape: Shape) =>
  Object.fromEntries(
    shape.options.map(option => [option.key, linkDefault(option)]),
  );

const onlyWhen = (item: { when?: string }) =>
  item.when === undefined ? '' : ` Used only with ${code(`${item.when}=1`)}.`;

const fieldValue = (field: ShapeField) => {
  if (field.kind === 'count') {
    const range = `${field.min} to ${field.max}`;
    const what = field.unitName ?? 'whole number';
    return field.step
      ? `${what}, a multiple of ${field.step} from ${range}`
      : `${what}, ${range}`;
  }
  return field.min === 0 ? 'length, 0 or more' : 'length, more than 0';
};

const fieldExample = (field: ShapeField) =>
  field.kind === 'count'
    ? String(field.example)
    : `${toInputValue(field.example, 'cm')} (cm)`;

/** What a field an option shows is while that option is off. */
const followNote = (field: ShapeField) => {
  if (field.kind !== 'length' || !field.when) return '';
  const off = `With ${code(`${field.when}=0`)} it is`;
  if (field.radiusOf)
    return `${off} the radius of ${code(field.radiusOf)} instead.`;
  if (field.sameAs) return `${off} the same as ${code(field.sameAs)} instead.`;
  return '';
};

const fieldRow = (field: ShapeField) => [
  code(field.key),
  [
    `${field.label}.`,
    field.hint ?? '',
    isRoundField(field)
      ? `Or give it across as ${code(`${field.key}_d`)} (${field.diameterLabel}).`
      : '',
    onlyWhen(field).trim(),
    followNote(field),
  ]
    .filter(Boolean)
    .join(' '),
  fieldValue(field),
  fieldExample(field),
];

const optionRow = (option: ShapeOption) => [
  code(option.key),
  `${option.label}. ${option.hint}${onlyWhen(option)}`,
  '`0` or `1`',
  code(flag(linkDefault(option))),
];

const choiceRow = (choice: ShapeChoice) => [
  code(choice.key),
  [
    `${choice.label}.`,
    ...choice.values.map(({ value, hint }) => `${code(value)}: ${hint}`),
    onlyWhen(choice).trim(),
  ]
    .filter(Boolean)
    .join(' '),
  orList(choice.values.map(({ value }) => code(value))),
  code(choice.example),
];

/**
 * A short link to the shape's example in cm: the version, the unit and every
 * measurement a link uses by default.
 */
export const exampleQuery = (shape: Shape) => {
  const options = linkDefaults(shape);
  return new URLSearchParams([
    ['v', '1'],
    ['unit', 'cm'],
    ...shape.fields
      .filter(field => isShown(field, options))
      .map(field => [
        field.key,
        field.kind === 'count'
          ? String(field.example)
          : toInputValue(field.example, 'cm'),
      ]),
  ]).toString();
};

const shapeSection = (shape: Shape) => [
  `### ${shape.name}: ${code(shapePath(shape.slug))}`,
  '',
  shape.intro,
  '',
  `Example (${shape.example.toLowerCase()}): ${SITE.url}${shapePath(shape.slug)}?${exampleQuery(shape)}`,
  '',
  ...table(
    ['Key', 'What it is', 'Value', 'Default'],
    [
      ...shape.fields.map(fieldRow),
      ...shape.options.map(optionRow),
      ...(shape.choices ?? []).map(choiceRow),
    ],
  ),
  '',
];

const mmAsCm = (mm: number) => String(toUnit(mm, 'cm'));

export const patternLinksText = () =>
  [
    `# Linking to a set-up pattern on ${SITE.name}`,
    '',
    `> Every shape page on ${SITE.url} opens a pattern generator. Add a query to the address and it opens with the measurements and settings already filled in: the 3D preview, the flat pattern and a printable PDF, ready to go. Use this to send someone a pattern sized for them.`,
    '',
    "This is the format the site's own share links and PDF QR codes use. It is versioned: keys are only ever added, never given a new meaning, so links keep working.",
    '',
    '## How a link is built',
    '',
    `${code(`${SITE.url}/{shape}?v=1&unit=cm&{measurements}&{settings}`)}`,
    '',
    `- ${code('v=1')} is required. Without it the page ignores the query and opens the shape's example.`,
    `- Always give ${code('unit')} (${orList(UNITS.map(code))}). Every length is read in it, except ${code('thickness')}, which is always in millimetres. Without it, lengths are read in whatever unit the visitor last used.`,
    "- Give every measurement listed for the shape. Anything left out takes the shape's example value, which won't match the rest of the sizes.",
    `- Numbers are plain decimals with no unit: ${code('28')}, ${code('28.5')}. A decimal comma (${code('28,5')}) also reads. Flags are ${code('1')} for on and ${code('0')} for off.`,
    `- A measurement around a circle can be given across instead: add ${code('_d')} to its key (${code('circumference_d=9')} for a 9 cm diameter). When both are given, the diameter is used.`,
    '- An unknown unit, material, paper or choice is ignored and the default used. A measurement that is not a number, or that the shape cannot be built from, opens with an error on that field for the visitor to fix.',
    `- Measure the body or form the piece goes on, unless the shape says to measure the outside of the finished piece. The generator adjusts for material thickness itself.`,
    '',
    '## Settings every shape takes',
    '',
    ...table(
      ['Key', 'What it is', 'Value', 'Default'],
      [
        [
          code('v'),
          'The link format version. Required.',
          code('1'),
          'none: without it the query is ignored',
        ],
        [
          code('unit'),
          'The unit every length is in.',
          orList(UNITS.map(code)),
          "the visitor's last unit, else `cm`",
        ],
        [
          code('material'),
          'What the piece is made from. Sets the thickness, compensation and seam allowance below to suit it, so give those only to override.',
          orList(MATERIALS.map(material => code(material.id))),
          code(MATERIALS[0].id),
        ],
        [
          code('thickness'),
          'Material thickness, always in mm.',
          `${THICKNESS_RANGE_MM.min} to ${THICKNESS_RANGE_MM.max}`,
          "the material's",
        ],
        [
          code('compensate'),
          'Adjust the pattern for the thickness, so the finished piece fits.',
          '`0` or `1`',
          "the material's",
        ],
        [
          code('seam'),
          'Add a seam allowance around each piece, for sewing.',
          '`0` or `1`',
          "the material's",
        ],
        [
          code('seamAmount'),
          `The seam allowance, in ${code('unit')}.`,
          `${mmAsCm(SEAM_RANGE_MM.min)} to ${mmAsCm(SEAM_RANGE_MM.max)} cm, or 0 to ${toInputValue(SEAM_RANGE_MM.max, 'in')} in`,
          "the material's, else 1 cm",
        ],
        [
          code('paper'),
          'The paper size the PDF is laid out on.',
          orList(Object.keys(PAPERS).map(code)),
          "the visitor's last paper, else `a4`",
        ],
      ],
    ),
    '',
    '### Materials',
    '',
    ...table(
      ['`material`', 'Name', 'Thickness', 'Compensate', 'Seam allowance'],
      MATERIALS.map(material => [
        code(material.id),
        material.name,
        `${material.thicknessMm} mm`,
        code(flag(material.compensate)),
        material.seam ? `${mmAsCm(material.seamMm)} cm` : 'none',
      ]),
    ),
    '',
    '### Paper',
    '',
    ...table(
      ['`paper`', 'Name'],
      Object.values(PAPERS).map(paper => [code(paper.id), paper.name]),
    ),
    '',
    '## Shapes',
    '',
    `Each shape's own keys. Lengths are in ${code('unit')}; the defaults are shown in cm. A key marked "used only with" another is ignored unless that option is on.`,
    '',
    ...SHAPES.flatMap(shapeSection),
    '## Other pages that take the same query',
    '',
    `- Pattern pages, such as ${SITE.url}${patternPath(patternSlugs()[0])}, open a shape set up for a costume piece. A query with ${code('v=1')} replaces that set-up entirely, so to adjust one, link to its shape page with every measurement instead.`,
    `- ${code('/embed/{shape}?{query}')} shows the same pattern in an iframe for another site. See ${SITE.url}${EMBED_GUIDE_PATH}.`,
  ]
    .join('\n')
    .concat('\n');
