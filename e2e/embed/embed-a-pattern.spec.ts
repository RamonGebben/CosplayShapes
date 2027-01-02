import { expect, test, type Page } from '@playwright/test';

/**
 * A page on another origin that frames the embed and keeps what it hears.
 * Loopback like the app, so Chrome lets it frame a local server.
 */
const hostOf = (baseURL = 'http://localhost:3000') => {
  const url = new URL('/__embed-host__', baseURL);
  url.hostname = '127.0.0.1';
  return url.href;
};

// Every setting the cone writes, the helmet's too, so it reads back the same.
const CONE =
  'v=1&unit=cm&circumference=22.0&height=15.0&head=57.0&ease=5.0&ends=0&helmet=0&material=eva&thickness=6&seamAmount=1.0&compensate=1&seam=0&paper=a4';

interface Heard {
  type: string;
  search?: string;
  shape?: string;
  summary?: string;
  reason?: string;
}

const openInHost = async (page: Page, src: string, baseURL?: string) => {
  const host = hostOf(baseURL);
  await page.route(host, route =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html>
        <script>
          window.heard = [];
          addEventListener('message', event => {
            if (event.data && event.data.source === 'cosplayshapes')
              window.heard.push(event.data);
          });
          window.tell = message =>
            document.getElementById('embed').contentWindow.postMessage(
              { source: 'host', protocol: 1, ...message },
              '*',
            );
        </script>
        <iframe id="embed" src="${baseURL ?? ''}${src}" width="900" height="560"
          style="border:0"></iframe>`,
    }),
  );
  await page.goto(host);
  return page.frameLocator('#embed');
};

const heard = (page: Page) =>
  page.evaluate(() => (window as unknown as { heard: Array<Heard> }).heard);

const heardOf = async (page: Page, type: string) =>
  (await heard(page)).filter(message => message.type === type);

const tell = (page: Page, message: Record<string, unknown>) =>
  page.evaluate(
    data =>
      (window as unknown as { tell: (message: unknown) => void }).tell(data),
    message,
  );

test.describe('an embedded pattern', () => {
  // The test server is on loopback; a real host frames the public site.
  test.beforeEach(({ context }) =>
    context.grantPermissions(['local-network-access']),
  );

  test('says it is ready, then sends one change once an edit settles', async ({
    page,
    baseURL,
  }) => {
    const embed = await openInHost(
      page,
      `/embed/cone?${CONE}&mode=edit`,
      baseURL,
    );
    await expect.poll(() => heardOf(page, 'ready')).toHaveLength(1);
    expect((await heardOf(page, 'ready'))[0]).toMatchObject({
      shape: 'cone',
      search: CONE,
      summary: 'Cone · 22 × 15 cm · EVA 6 mm',
    });

    const height = embed.getByLabel(/^Height/);
    await height.clear();
    await height.pressSequentially('40');
    // Typing alone tells the host nothing: half a number isn't a pattern.
    await page.waitForTimeout(600);
    expect(await heardOf(page, 'change')).toHaveLength(0);

    await height.press('Tab');
    await expect.poll(() => heardOf(page, 'change')).toHaveLength(1);
    const [change] = await heardOf(page, 'change');
    expect(new URLSearchParams(change.search).get('height')).toBe('40');
    expect(change.summary).toBe('Cone · 22 × 40 cm · EVA 6 mm');
  });

  test('takes new settings from the host without sending them back', async ({
    page,
    baseURL,
  }) => {
    const embed = await openInHost(
      page,
      `/embed/cone?${CONE}&mode=edit`,
      baseURL,
    );
    await expect.poll(() => heardOf(page, 'ready')).toHaveLength(1);

    await tell(page, {
      type: 'set-state',
      search: CONE.replace('height=15.0', 'height=20.0'),
    });
    await expect(embed.getByLabel(/^Height/)).toHaveValue('20.0');
    await page.waitForTimeout(600);
    expect(await heardOf(page, 'change')).toHaveLength(0);
  });

  test('shows and hides its settings when the host switches mode', async ({
    page,
    baseURL,
  }) => {
    const embed = await openInHost(page, `/embed/cone?${CONE}`, baseURL);
    await expect.poll(() => heardOf(page, 'ready')).toHaveLength(1);
    const settings = embed.getByRole('form', { name: 'Pattern settings' });
    await expect(settings).toHaveCount(0);

    await tell(page, { type: 'set-mode', mode: 'edit' });
    await expect(settings).toBeVisible();
    await expect(
      embed.getByRole('button', { name: 'Download PDF' }),
    ).toBeVisible();

    await tell(page, { type: 'set-mode', mode: 'view' });
    await expect(settings).toHaveCount(0);
  });

  test('links back to the full pattern', async ({ page, baseURL }) => {
    const embed = await openInHost(page, `/embed/cone?${CONE}`, baseURL);
    const link = embed.getByRole('link', { name: /Open full pattern/ });
    await expect(link).toHaveAttribute('target', '_blank');
    const href = new URL((await link.getAttribute('href'))!);
    expect(href.pathname).toBe('/cone');
    expect(href.searchParams.get('height')).toBe('15.0');
    expect(href.searchParams.get('utm_source')).toBe('embed');
    expect(href.searchParams.get('mode')).toBeNull();
  });

  test('says when it can’t read its settings', async ({ page, baseURL }) => {
    const embed = await openInHost(
      page,
      `/embed/cone?${CONE.replace('v=1', 'v=9')}`,
      baseURL,
    );
    await expect(
      embed.getByText('This pattern’s settings couldn’t be read.'),
    ).toBeVisible();
    await expect
      .poll(() => heardOf(page, 'error'))
      .toEqual([
        {
          source: 'cosplayshapes',
          protocol: 1,
          type: 'error',
          reason: 'bad-settings',
        },
      ]);
    expect(await heardOf(page, 'ready')).toHaveLength(0);
  });

  test('shows the model once the host replaces unreadable settings', async ({
    page,
    baseURL,
  }) => {
    const embed = await openInHost(
      page,
      `/embed/cone?${CONE.replace('v=1', 'v=9')}`,
      baseURL,
    );
    await expect(
      embed.getByText('This pattern’s settings couldn’t be read.'),
    ).toBeVisible();

    await tell(page, { type: 'set-state', search: CONE });
    await expect(
      embed.getByRole('img', { name: /Cone, finished/ }).locator('canvas'),
    ).toBeAttached();
  });

  test('tells the host about a shape that doesn’t exist', async ({
    page,
    baseURL,
  }) => {
    await openInHost(page, `/embed/no-such-shape?${CONE}`, baseURL);
    await expect
      .poll(async () => (await heardOf(page, 'error'))[0]?.reason)
      .toBe('unknown-shape');
  });

  test('starts a new pattern from a picked shape', async ({
    page,
    baseURL,
  }) => {
    const embed = await openInHost(page, '/embed?mode=edit', baseURL);
    await embed.getByRole('button', { name: 'Cone', exact: true }).click();
    await expect.poll(() => heardOf(page, 'change')).toHaveLength(1);
    expect((await heardOf(page, 'change'))[0]).toMatchObject({
      shape: 'cone',
      search: CONE,
    });
    await expect(embed.getByLabel(/^Height/)).toHaveValue('15.0');
  });
});

test.describe('framing and caching headers', () => {
  test('lets anyone frame the embed, and only the site frame the rest', async ({
    request,
  }) => {
    for (const path of [`/embed/cone?${CONE}`, '/embed']) {
      const embed = await request.get(path);
      expect(embed.headers()['content-security-policy']).toBe(
        'frame-ancestors *',
      );
      expect(embed.headers()['x-robots-tag']).toBe('noindex');
    }

    const generator = await request.get('/cone');
    expect(generator.headers()['content-security-policy']).toBe(
      "frame-ancestors 'self'",
    );
    expect(generator.headers()['x-robots-tag']).toBeUndefined();
  });

  test('serves a still that caches for good and reads cross-origin', async ({
    request,
  }) => {
    const still = await request.get(`/embed/cone/preview.png?${CONE}`);
    expect(still.status()).toBe(200);
    expect(still.headers()['content-type']).toBe('image/png');
    expect(still.headers()['cache-control']).toContain('immutable');
    expect(still.headers()['access-control-allow-origin']).toBe('*');
    expect((await still.body()).byteLength).toBeLessThan(150_000);
  });
});

test('copies an embed snippet for the pattern from the generator', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(`/cone?${CONE}`);
  await page.getByRole('button', { name: 'More export options' }).click();
  await page.getByRole('menuitem', { name: /Embed/ }).click();

  const dialog = page.getByRole('dialog', { name: 'Embed this pattern' });
  await dialog.getByRole('button', { name: 'Dark' }).click();
  await expect(
    dialog
      .frameLocator('iframe[title="Preview of the embed"]')
      .getByRole('link', { name: /Open full pattern/ }),
  ).toBeVisible();

  await dialog.getByRole('button', { name: 'Copy code' }).click();
  await expect(dialog.getByText(/^Copied/)).toBeVisible();
  const snippet = await page.evaluate(() => navigator.clipboard.readText());
  expect(snippet).toContain(
    `src="https://cosplayshapes.com/embed/cone?${CONE.replaceAll('&', '&amp;')}&amp;theme=dark"`,
  );
  expect(snippet).toContain(
    'title="Cone · 22 × 15 cm · EVA 6 mm (CosplayShapes)"',
  );
});

test('the embedding guide shows a live embed to try', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['local-network-access']);
  await page.goto('/embed-a-pattern');
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Embed a pattern in your tutorial',
    }),
  ).toBeVisible();
  const demo = page.frameLocator(
    'iframe[title="An embedded cone pattern you can resize"]',
  );
  await expect(demo.getByLabel(/^Height/)).toHaveValue('15.0');
  await expect(
    demo.getByRole('link', { name: /Open full pattern/ }),
  ).toBeVisible();
});
