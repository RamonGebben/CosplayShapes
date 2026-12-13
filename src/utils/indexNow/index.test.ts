import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { INDEXNOW_KEY, INDEXNOW_KEY_PATH, indexNowSubmission } from '.';

describe('INDEXNOW_KEY', () => {
  it('is served verbatim from public/<key>.txt', () => {
    const file = readFileSync(
      join(process.cwd(), 'public', INDEXNOW_KEY_PATH),
      'utf8',
    );
    expect(file.trim()).toBe(INDEXNOW_KEY);
  });

  it('is a valid IndexNow key (8-128 chars of a-z, A-Z, 0-9, -)', () => {
    expect(INDEXNOW_KEY).toMatch(/^[a-zA-Z0-9-]{8,128}$/);
  });
});

describe('indexNowSubmission', () => {
  it('builds absolute, de-duplicated URLs on the site host', () => {
    expect(
      indexNowSubmission('https://cosplayshapes.com', [
        '/',
        '/patterns/mushroom-hat',
        '/',
      ]),
    ).toEqual({
      host: 'cosplayshapes.com',
      key: INDEXNOW_KEY,
      keyLocation: `https://cosplayshapes.com${INDEXNOW_KEY_PATH}`,
      urlList: [
        'https://cosplayshapes.com/',
        'https://cosplayshapes.com/patterns/mushroom-hat',
      ],
    });
  });

  it('sends nothing without paths', () => {
    expect(indexNowSubmission('https://cosplayshapes.com', [])).toBeNull();
  });

  it.each([
    undefined,
    '',
    'not a url',
    'http://localhost:3000',
    'http://x.dev',
  ])('sends nothing for a non-public origin (%s)', siteUrl => {
    expect(indexNowSubmission(siteUrl, ['/'])).toBeNull();
  });
});
