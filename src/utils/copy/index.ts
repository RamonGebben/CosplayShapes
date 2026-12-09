/**
 * Page copy, written in the Markdown files in `content/`, so it can be edited
 * and reviewed without touching code. The files are bundled into the build as
 * strings, so nothing reads `content/` from disk while the site runs.
 */
import { Marked, type Token, type Tokens } from 'marked';
import { parse as parseYaml } from 'yaml';
import { MATERIALS, type MaterialId } from '~/utils/materials';
import { isShapeSlug, type ShapeSlug } from '~/utils/shapes';

/**
 * Every copy file's text, keyed by its path in `content/`, e.g. `home.md`.
 * Turbopack and Vite both bundle these at build time (`?raw` is matched by a
 * rule in next.config); in development, an edit to a file reloads this module.
 */
const FILES: Record<string, string> = Object.fromEntries(
  Object.entries(
    import.meta.glob<{ default: string }>(
      [
        './home.md',
        './embed.md',
        './materials/*.md',
        './patterns/*.md',
        './shapes/*.md',
      ],
      { base: '../../../content', query: '?raw', eager: true },
    ),
  ).map(([path, module]) => [path.replace(/^\.\//, ''), module.default]),
);

/** The section whose `###` headings are questions, each answered below it. */
export const QUESTIONS_HEADING = 'Questions';

export interface CopyMeta {
  /** The page title in search results, before " · CosplayShapes". */
  title: string;
  /** The snippet under the title in search results. */
  description: string;
  keywords: Array<string>;
  /** The heading over the copy on the page. */
  heading: string;
}

export interface HomeMeta extends CopyMeta {
  /** The heading over the guide below the shapes; `heading` is the page's h1. */
  guideHeading: string;
}

export interface ShapeMeta extends CopyMeta {
  /** Shapes to link to from this one, in order. */
  related: Array<ShapeSlug>;
}

/** A page for one thing makers build, opening the generator preset for it. */
export interface PatternMeta extends CopyMeta {
  /** The shape it's made from. */
  shape: ShapeSlug;
  /** What it's called on the stage's title card, e.g. "Bracer". */
  name: string;
  /** The generator's starting settings, in a share link's keys and units. */
  preset: Record<string, string>;
  related: Array<ShapeSlug>;
}

/** A page about one material and how it changes a pattern. */
export interface MaterialMeta extends CopyMeta {
  material: MaterialId;
}

export interface CopySection {
  heading: string;
  html: string;
}

export interface Question {
  question: string;
  html: string;
  /** The answer without markup, for structured data. */
  text: string;
}

export interface Copy<Meta extends CopyMeta = CopyMeta> {
  meta: Meta;
  /** The paragraphs before the first section. */
  intro: string;
  introText: string;
  sections: Array<CopySection>;
  questions: Array<Question>;
}

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
};

/** HTML as the plain text a reader would see. */
export const toText = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(amp|lt|gt|quot|#39);/g, entity => ENTITIES[entity])
    .replace(/\s+/g, ' ')
    .replace(/\s([.,;:!?])/g, '$1')
    .trim();

const markdown = new Marked({ gfm: true });

/**
 * Renders tokens with their headings moved down a level: the page supplies
 * the heading above them, so `###` in a file is an `h4` on the page.
 */
const render = (tokens: Array<Token>) =>
  markdown.parser(
    tokens.map(token =>
      token.type === 'heading'
        ? { ...token, depth: (token as Tokens.Heading).depth + 1 }
        : token,
    ),
  );

const isHeading = (token: Token, depth: number): token is Tokens.Heading =>
  token.type === 'heading' && (token as Tokens.Heading).depth === depth;

/** Splits tokens at each heading of a depth, keeping what comes before. */
const splitAt = (tokens: Array<Token>, depth: number) =>
  tokens.reduce<{
    before: Array<Token>;
    parts: Array<{ heading: string; tokens: Array<Token> }>;
  }>(
    (split, token) => {
      if (isHeading(token, depth)) {
        return {
          ...split,
          parts: [...split.parts, { heading: token.text, tokens: [] }],
        };
      }
      const last = split.parts.at(-1);
      if (!last) return { ...split, before: [...split.before, token] };
      last.tokens.push(token);
      return split;
    },
    { before: [], parts: [] },
  );

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

/** Splits a file into its YAML frontmatter and its Markdown body. */
export const parseCopyFile = (source: string, file = 'copy') => {
  const match = FRONTMATTER.exec(source);
  if (!match) throw new Error(`${file}: missing the --- frontmatter --- block`);
  const data: unknown = parseYaml(match[1]);
  if (typeof data !== 'object' || data === null) {
    throw new Error(`${file}: frontmatter must be a list of fields`);
  }
  const tokens = markdown.lexer(source.slice(match[0].length));
  const { before, parts } = splitAt(tokens, 2);
  const intro = render(before);
  const questionsPart = parts.find(part => part.heading === QUESTIONS_HEADING);
  const questions = questionsPart
    ? splitAt(questionsPart.tokens, 3).parts.map(part => {
        const html = render(part.tokens);
        return { question: part.heading, html, text: toText(html) };
      })
    : [];
  return {
    data: data as Record<string, unknown>,
    intro,
    introText: toText(intro),
    sections: parts
      .filter(part => part !== questionsPart)
      .map(part => ({ heading: part.heading, html: render(part.tokens) })),
    questions,
  };
};

const text = (data: Record<string, unknown>, key: string, file: string) => {
  const value = data[key];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`${file}: frontmatter needs a "${key}"`);
  }
  return value.trim();
};

const list = (data: Record<string, unknown>, key: string, file: string) => {
  const value = data[key] ?? [];
  if (!Array.isArray(value) || value.some(item => typeof item !== 'string')) {
    throw new Error(`${file}: "${key}" must be a list of words or phrases`);
  }
  return value as Array<string>;
};

const readMeta = (data: Record<string, unknown>, file: string): CopyMeta => ({
  title: text(data, 'title', file),
  description: text(data, 'description', file),
  keywords: list(data, 'keywords', file),
  heading: text(data, 'heading', file),
});

const readHomeMeta = (
  data: Record<string, unknown>,
  file: string,
): HomeMeta => ({
  ...readMeta(data, file),
  guideHeading: text(data, 'guideHeading', file),
});

const shapes = (data: Record<string, unknown>, key: string, file: string) => {
  const slugs = list(data, key, file);
  const unknown = slugs.filter(slug => !isShapeSlug(slug));
  if (unknown.length > 0) {
    throw new Error(`${file}: no shape called ${unknown.join(', ')}`);
  }
  return slugs as Array<ShapeSlug>;
};

const readShapeMeta = (
  data: Record<string, unknown>,
  file: string,
): ShapeMeta => ({
  ...readMeta(data, file),
  related: shapes(data, 'related', file),
});

const readPatternMeta = (
  data: Record<string, unknown>,
  file: string,
): PatternMeta => {
  const shape = text(data, 'shape', file);
  if (!isShapeSlug(shape)) throw new Error(`${file}: no shape called ${shape}`);
  const preset = data.preset;
  if (typeof preset !== 'object' || preset === null || Array.isArray(preset)) {
    throw new Error(`${file}: "preset" must be a list of settings`);
  }
  return {
    ...readMeta(data, file),
    shape,
    name: text(data, 'name', file),
    preset: Object.fromEntries(
      // A link writes a flag as 1 or 0, so `true` in a file means 1.
      Object.entries(preset).map(([key, value]) => [
        key,
        typeof value === 'boolean' ? (value ? '1' : '0') : String(value),
      ]),
    ),
    related: shapes(data, 'related', file),
  };
};

const readMaterialMeta = (
  data: Record<string, unknown>,
  file: string,
): MaterialMeta => {
  const material = text(data, 'material', file);
  const known = MATERIALS.find(item => item.id === material);
  if (!known) throw new Error(`${file}: no material called ${material}`);
  return { ...readMeta(data, file), material: known.id };
};

const readFile = (path: string) => {
  const source = FILES[path];
  if (source === undefined) throw new Error(`content/${path} doesn't exist`);
  return source;
};

/** Each file is parsed once; an edit in development reloads the module. */
const cache = new Map<string, Copy<CopyMeta>>();

const load = <Meta extends CopyMeta>(
  path: string,
  toMeta: (data: Record<string, unknown>, file: string) => Meta,
): Copy<Meta> => {
  const cached = cache.get(path);
  if (cached) return cached as Copy<Meta>;
  const { data, ...body } = parseCopyFile(readFile(path), `content/${path}`);
  const copy = { meta: toMeta(data, `content/${path}`), ...body };
  cache.set(path, copy);
  return copy;
};

/** The homepage's copy: `content/home.md`. */
export const homeCopy = () => load('home.md', readHomeMeta);

/** The pages in a folder of `content/`, by their file names. */
const slugsIn = (folder: string) =>
  Object.keys(FILES)
    .filter(path => path.startsWith(`${folder}/`))
    .map(path => path.slice(`${folder}/`.length, -'.md'.length))
    .sort();

/** Every page for a thing makers build: `content/patterns/*.md`. */
export const patternSlugs = () => slugsIn('patterns');

/** A use page's copy: `content/patterns/<slug>.md`. */
export const patternCopy = (slug: string) =>
  load(`patterns/${slug}.md`, readPatternMeta);

/** The use pages built from a shape, e.g. bracer and greave for the truncated cone. */
export const patternsOf = (shape: ShapeSlug) =>
  patternSlugs().filter(slug => patternCopy(slug).meta.shape === shape);

/** Every material page: `content/materials/*.md`. */
export const materialSlugs = () => slugsIn('materials');

/** A material page's copy: `content/materials/<slug>.md`. */
export const materialCopy = (slug: string) =>
  load(`materials/${slug}.md`, readMaterialMeta);

/** The embedding guide's copy: `content/embed.md`. */
export const embedCopy = () => load('embed.md', readMeta);

/** A shape page's copy: `content/shapes/<slug>.md`. */
export const shapeCopy = (slug: ShapeSlug) =>
  load(`shapes/${slug}.md`, readShapeMeta);
