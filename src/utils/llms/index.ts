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
  SITE,
  materialPath,
  patternPath,
  shapePath,
} from '~/utils/seo';
import { TIERS } from '~/utils/shapes';

const entry = (meta: CopyMeta, path: string) =>
  `- [${meta.title}](${SITE.url}${path}): ${meta.description}`;

/** A section listing pages, or nothing when there are none. */
const listing = (title: string, entries: Array<string>) =>
  entries.length === 0 ? [] : [`## ${title}`, '', ...entries, ''];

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
    ...listing('Embedding', [entry(embedCopy().meta, EMBED_GUIDE_PATH)]),
    ...(questions.length > 0 ? ['## Questions', '', ...questions] : []),
  ]
    .join('\n')
    .trimEnd()
    .concat('\n');
};
