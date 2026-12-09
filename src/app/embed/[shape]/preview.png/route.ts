import { renderPreview } from '~/app/_og/preview';
import { buildState } from '~/utils/generatorState';
import { PAPERS, layoutPattern } from '~/utils/layout';
import { patternSummary } from '~/utils/patternText';
import { getShape, isShapeSlug } from '~/utils/shapes';
import { readSearch } from '~/utils/shareUrl';

/**
 * The query fully decides the image and `v` versions what it means, so a
 * copy never goes stale. Readable cross-origin, so a host's service worker
 * can keep one for offline use.
 */
const BUILT = {
  'Cache-Control': 'public, max-age=31536000, immutable',
  'Access-Control-Allow-Origin': '*',
};

/**
 * A still that couldn't be drawn (a version this build doesn't know yet, or
 * settings that don't build) is kept briefly, so a newer deploy can replace it.
 */
const UNBUILT = {
  'Cache-Control': 'public, max-age=300',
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
  const { state, versionKnown } = readSearch(
    shape,
    new URL(request.url).searchParams,
  );
  const { result } = buildState(state);
  const built = versionKnown && result?.ok ? result.pattern : undefined;
  return renderPreview({
    slug: shape,
    summary: built ? patternSummary(state) : getShape(shape).name,
    layout: built && layoutPattern(built.pieces, PAPERS[state.paper]),
    headers: built ? BUILT : UNBUILT,
  });
};
