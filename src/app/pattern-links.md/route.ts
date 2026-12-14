import { patternLinksText } from '~/utils/patternLinks';

/** How to write a link that opens a set-up pattern, for AI assistants. */
export const GET = () =>
  new Response(patternLinksText(), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
