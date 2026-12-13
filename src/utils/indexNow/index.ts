/**
 * IndexNow (https://www.indexnow.org): tells Bing (and the other engines that
 * share submissions: Yandex, Seznam, Naver…) that public URLs changed, so they
 * recrawl now instead of whenever the sitemap is next read.
 *
 * The key is public by design: IndexNow proves we own the host by fetching
 * `/<key>.txt` and checking it holds the key, served from
 * `public/<key>.txt`. `src/utils/indexNow/index.test.ts` keeps that file in
 * step with this constant.
 *
 * No imports: `scripts/indexnow-submit.mjs` loads this file straight into
 * Node, which strips the types but doesn't resolve the `~` alias.
 */
export const INDEXNOW_KEY = 'f047801c128848bc87f1734b3ca37ddd';

/** Where the key file is served. */
export const INDEXNOW_KEY_PATH = `/${INDEXNOW_KEY}.txt`;

/** The shared endpoint; it forwards each submission to every participating engine. */
const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';

/** IndexNow accepts at most 10,000 URLs per POST. */
export const INDEXNOW_MAX_URLS = 10_000;

type IndexNowSubmission = {
  host: string;
  key: string;
  keyLocation: string;
  urlList: Array<string>;
};

/**
 * The JSON body for one IndexNow POST, or null when there's nothing worth
 * sending: no paths, or a site URL that isn't a public https origin (local
 * dev, a typo) — the engines would reject it anyway, since they can't fetch a
 * key file from `localhost`.
 */
export const indexNowSubmission = (
  siteUrl: string | null | undefined,
  paths: ReadonlyArray<string>,
): IndexNowSubmission | null => {
  if (!siteUrl || paths.length === 0) return null;
  let origin: URL;
  try {
    origin = new URL(siteUrl);
  } catch {
    return null;
  }
  if (origin.protocol !== 'https:' || origin.hostname === 'localhost')
    return null;

  const urlList = [
    ...new Set(paths.map(path => new URL(path, origin).toString())),
  ].slice(0, INDEXNOW_MAX_URLS);

  return {
    host: origin.host,
    key: INDEXNOW_KEY,
    keyLocation: new URL(INDEXNOW_KEY_PATH, origin).toString(),
    urlList,
  };
};

/** POSTs a submission. 200 and 202 (key validation pending) both mean accepted. */
export const postIndexNow = (
  submission: IndexNowSubmission,
  init?: Pick<RequestInit, 'signal'>,
): Promise<Response> =>
  fetch(INDEXNOW_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(submission),
    ...init,
  });
