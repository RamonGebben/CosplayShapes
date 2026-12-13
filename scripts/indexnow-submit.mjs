/**
 * Submits every URL in the live sitemap to IndexNow (Bing et al.) in one go.
 * Every public page here only changes on a deploy, so run it after a
 * production deploy that changed public pages, or once to seed the site.
 * IndexNow wants changed URLs, not the same full list on every deploy, so
 * don't wire it into CI.
 *
 * Usage:
 *   pnpm indexnow:submit                         # dry run against https://cosplayshapes.com
 *   pnpm indexnow:submit --send                  # the real submission
 *   pnpm indexnow:submit --site=https://… --send # another origin
 */

// Node strips the types on import, so the script shares the app's key/payload code.
import {
  INDEXNOW_MAX_URLS,
  indexNowSubmission,
  postIndexNow,
} from '../src/utils/indexNow/index.ts';

const DEFAULT_SITE = 'https://cosplayshapes.com';

const args = process.argv.slice(2);
const send = args.includes('--send');
const site =
  args.find(arg => arg.startsWith('--site='))?.slice('--site='.length) ??
  DEFAULT_SITE;

const sitemapResponse = await fetch(new URL('/sitemap.xml', site));
if (!sitemapResponse.ok) {
  throw new Error(`sitemap.xml answered ${sitemapResponse.status}`);
}
const sitemap = await sitemapResponse.text();
const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  ([, loc]) => new URL(loc).pathname,
);

// IndexNow caps a POST at INDEXNOW_MAX_URLS, so a bigger sitemap goes in batches.
const batches = Array.from(
  { length: Math.ceil(paths.length / INDEXNOW_MAX_URLS) },
  (_, index) =>
    paths.slice(index * INDEXNOW_MAX_URLS, (index + 1) * INDEXNOW_MAX_URLS),
);
const submissions = batches.map(batch => indexNowSubmission(site, batch));
if (submissions.length === 0 || submissions.some(submission => !submission)) {
  throw new Error(
    `nothing to submit for ${site}: the sitemap listed no URLs, or the site isn't a public https origin`,
  );
}

for (const submission of submissions) {
  console.log(`${submission.urlList.length} URLs on ${submission.host}`);
  submission.urlList.forEach(url => console.log(`  ${url}`));

  if (!send) {
    console.log('Dry run: pass --send to submit.');
  } else {
    const response = await postIndexNow(submission);
    console.log(`IndexNow answered ${response.status} ${response.statusText}`);
    console.log(await response.text());
    if (!response.ok) process.exitCode = 1;
  }
}
