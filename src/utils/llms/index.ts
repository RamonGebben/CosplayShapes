/**
 * The site as plain Markdown for AI assistants (llmstxt.org). Server only:
 * built from the same copy as the pages, so the two never drift apart.
 */
import {
  embedCopy,
  homeCopy,
  materialCopy,
  materialSlugs,
  patternCopy,
  patternSlugs,
  shapeCopy,
  type CopyMeta,
} from '~/utils/copy';
import {
  EMBED_GUIDE_PATH,
  PATTERN_LINKS_PATH,
  SITE,
  materialPath,
  patternPath,
  shapePath,
} from '~/utils/seo';
import { exampleQuery } from '~/utils/patternLinks';
import { TIERS, getShape } from '~/utils/shapes';

const entry = (meta: CopyMeta, path: string) =>
  `- [${meta.title}](${SITE.url}${path}): ${meta.description}`;

/** A section listing pages, or nothing when there are none. */
const listing = (title: string, entries: Array<string>) =>
  entries.length === 0 ? [] : [`## ${title}`, '', ...entries, ''];

/** Enough to write a working link from here; the reference has every key. */
const linking = () => {
  const cylinder = getShape('cylinder');
  return [
    '## Linking to a set-up pattern',
    '',
    `A shape page opens with your sizes when its address carries them, so you can send someone a pattern ready to print. Start the query with \`v=1\` (required) and \`unit=cm\` or \`unit=in\`, then give every measurement the shape lists, in that unit. For example: ${SITE.url}${shapePath(cylinder.slug)}?${exampleQuery(cylinder)}`,
    '',
    `- [Pattern link reference](${SITE.url}${PATTERN_LINKS_PATH}): every shape's measurement keys, options, ranges and defaults, plus material, thickness, seam allowance and paper size.`,
    '',
  ];
};

export const llmsText = () => {
  const home = homeCopy();
  const tiers = TIERS.flatMap(tier =>
    tier.categories.flatMap(category => [
      `## ${tier.name}: ${category.name}`,
      '',
      ...category.shapes.map(shape => {
        return entry(shapeCopy(shape.slug).meta, shapePath(shape.slug));
      }),
      '',
    ]),
  );
  const questions = home.questions.flatMap(({ question, text }) => [
    `### ${question}`,
    '',
    text,
    '',
  ]);
  return [
    `# ${SITE.name}`,
    '',
    `> ${home.meta.description}`,
    '',
    home.introText,
    '',
    ...listing(
      'Patterns by costume piece',
      patternSlugs().map(slug =>
        entry(patternCopy(slug).meta, patternPath(slug)),
      ),
    ),
    ...tiers,
    ...listing(
      'Materials',
      materialSlugs().map(slug =>
        entry(materialCopy(slug).meta, materialPath(slug)),
      ),
    ),
    ...linking(),
    ...listing('Embedding', [entry(embedCopy().meta, EMBED_GUIDE_PATH)]),
    ...(questions.length > 0 ? ['## Questions', '', ...questions] : []),
  ]
    .join('\n')
    .trimEnd()
    .concat('\n');
};
