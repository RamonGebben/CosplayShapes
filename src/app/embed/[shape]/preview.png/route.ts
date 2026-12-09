import { renderPreview } from '~/app/_og/preview';
import { toBuildInput } from '~/utils/generatorState';
import { PAPERS, layoutPattern } from '~/utils/layout';
import { buildPattern } from '~/utils/pattern';
import { patternSummary } from '~/utils/patternText';
import { getShape, isShapeSlug } from '~/utils/shapes';
import { isReadableVersion, stateFromSearch } from '~/utils/shareUrl';

/**
 * The query fully decides the image and `v` versions what it means, so a
 * copy never goes stale. Readable cross-origin, so a host's service worker
 * can keep one for offline use.
 */
const HEADERS = {
  'Cache-Control': 'public, max-age=31536000, immutable',
  'Access-Control-Allow-Origin': '*',
};

/** A still of an embed's settings, for at-rest, offline and link previews. */
export const GET = async (
  request: Request,
  { params }: RouteContext<'/embed/[shape]/preview.png'>,
) => {
  const { shape } = await params;
  if (!isShapeSlug(shape))
    return new Response('Unknown shape', { status: 404 });
  const search = new URL(request.url).searchParams;
  const readable = isReadableVersion(search);
  const state = stateFromSearch(
    shape,
    readable ? search : new URLSearchParams(),
  );
  const { input, errors } = toBuildInput(state);
  const result =
    readable && Object.keys(errors).length === 0
      ? buildPattern(shape, input)
      : undefined;
  return renderPreview({
    slug: shape,
    summary: result?.ok ? patternSummary(state) : getShape(shape).name,
    layout: result?.ok
      ? layoutPattern(result.pattern.pieces, PAPERS[state.paper])
      : undefined,
    headers: HEADERS,
  });
};
