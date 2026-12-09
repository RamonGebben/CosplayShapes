import { expect, test } from '@playwright/test';

// The site's ground in the light palette; dark only exists for embeds.
const LIGHT_GROUND = 'rgb(247, 247, 242)';

test.use({ colorScheme: 'dark' });

for (const path of ['/cone', '/no-such-page', '/no/such/page']) {
  test(`${path} stays light on a dark-mode machine`, async ({ page }) => {
    await page.goto(path);
    await expect
      .poll(() =>
        page.evaluate(() => getComputedStyle(document.body).backgroundColor),
      )
      .toBe(LIGHT_GROUND);
  });
}
