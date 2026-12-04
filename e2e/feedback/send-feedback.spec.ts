import { expect, test } from '@playwright/test';

test('opens the feedback tab on a shape page and sends feedback with page context', async ({
  page,
}) => {
  let postedBody: Record<string, unknown> | undefined;

  await page.route('**/api/feedback', async route => {
    const request = route.request();
    postedBody = request.postDataJSON() as Record<string, unknown>;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true }),
    });
  });

  await page.goto('/cone?h=22');
  await page.getByRole('button', { name: 'Send feedback' }).click();

  const dialog = page.getByRole('dialog', { name: 'Send feedback' });
  await expect(dialog).toBeVisible();

  await dialog.getByRole('button', { name: 'Feature' }).click();
  await dialog
    .getByLabel(/Message/)
    .fill('Could we add a seam allowance preset for 6mm foam?');
  await dialog.getByLabel(/Email for a reply/).fill('maker@example.com');

  // Wait past the anti-bot minimum submit delay before clicking send.
  await page.waitForTimeout(1300);
  await dialog.getByRole('button', { name: 'Send feedback' }).click();

  await expect(
    dialog.getByText('Thanks — your feedback is on its way.'),
  ).toBeVisible();

  expect(postedBody).toMatchObject({
    kind: 'feature',
    message: 'Could we add a seam allowance preset for 6mm foam?',
    replyTo: 'maker@example.com',
    context: {
      pathname: '/cone',
      search: '?h=22',
    },
  });

  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(dialog).toBeHidden();
});

test('opens the feedback modal from the home FAQ mistake link', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByText('Are the patterns made with AI?').click();
  await page
    .getByRole('link', { name: 'report it via the feedback modal' })
    .click();

  const dialog = page.getByRole('dialog', { name: 'Send feedback' });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole('button', { name: 'Correction' }),
  ).toHaveAttribute('aria-pressed', 'true');
});
