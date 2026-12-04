/**
 * Page copy, read from the Markdown files in `content/`, so it can be edited
 * and reviewed without touching code. Server only: it reads the files from
 * disk while the pages are built.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Marked, type Token, type Tokens } from 'marked';
import { parse as parseYaml } from 'yaml';
import { isShapeSlug, type ShapeSlug } from '~/utils/shapes';

const CONTENT_DIR = join(process.cwd(), 'content');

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

const readShapeMeta = (
  data: Record<string, unknown>,
  file: string,
): ShapeMeta => {
  const related = list(data, 'related', file);
  const unknown = related.filter(slug => !isShapeSlug(slug));
  if (unknown.length > 0) {
    throw new Error(`${file}: no shape called ${unknown.join(', ')}`);
  }
  return {
    ...readMeta(data, file),
    related: related as Array<ShapeSlug>,
  };
};

const readFile = (path: string) =>
  readFileSync(join(CONTENT_DIR, path), 'utf8');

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

/** A shape page's copy: `content/shapes/<slug>.md`. */
export const shapeCopy = (slug: ShapeSlug) =>
  load(`shapes/${slug}.md`, readShapeMeta);
