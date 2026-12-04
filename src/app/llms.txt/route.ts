import { llmsText } from '~/utils/llms';

/** A plain-text map of the site for AI assistants, per llmstxt.org. */
export const GET = () =>
  new Response(llmsText(), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
