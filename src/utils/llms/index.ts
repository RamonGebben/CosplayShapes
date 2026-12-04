/**
 * The site as plain Markdown for AI assistants (llmstxt.org). Server only:
 * built from the same copy as the pages, so the two never drift apart.
 */
import { homeCopy, shapeCopy } from '~/utils/copy';
import { SITE, shapePath } from '~/utils/seo';
import { TIERS } from '~/utils/shapes';

export const llmsText = () => {
  const home = homeCopy();
  const tiers = TIERS.flatMap(tier =>
    tier.categories.flatMap(category => [
      `## ${tier.name}: ${category.name}`,
      '',
      ...category.shapes.map(shape => {
        const { meta } = shapeCopy(shape.slug);
        return `- [${meta.title}](${SITE.url}${shapePath(shape.slug)}): ${meta.description}`;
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
    ...tiers,
    ...(questions.length > 0 ? ['## Questions', '', ...questions] : []),
  ]
    .join('\n')
    .trimEnd()
    .concat('\n');
};
