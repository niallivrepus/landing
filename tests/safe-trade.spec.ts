import { expect, test, type Page } from '@playwright/test';
import { primeCookieConsent } from './helpers';

/** `/trade/<id>#k=<invite code>` (`pages/SafeTradePage.tsx`). The `safe_trade_peek` call is always stubbed here. */
const TRADE_ID = '3f2b8c1e-7a4d-4e9b-9c55-0d1e2f3a4b5c';
const TOKEN = 'test-invite-code';
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };

const TRADE = {
  available: true,
  kind: 'thing',
  title: 'Film camera with the 50mm lens',
  checklist: ['Camera body and lens', 'Strap and lens cap'],
  revisions: 2,
  amount: 250,
  currency: 'TEST',
  due_at: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
  seller: { username: 'maya', display_name: 'Maya Lin', identity_photo_path: null, identity_photo_masked: false },
};

/** Stubs the RPC. Returns what the page sent: each request's URL and JSON body. */
async function mockPeek(page: Page, answer: { status?: number; body: unknown }) {
  const calls: Array<{ url: string; body: Record<string, unknown> }> = [];
  await page.route('**/rest/v1/rpc/safe_trade_peek**', async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fulfill({ status: 204, headers: CORS });
      return;
    }
    calls.push({ url: route.request().url(), body: JSON.parse(route.request().postData() ?? '{}') });
    await route.fulfill({
      status: answer.status ?? 200,
      headers: { ...CORS, 'content-type': 'application/json' },
      body: JSON.stringify(answer.body),
    });
  });
  return calls;
}

test.beforeEach(async ({ page }) => {
  await primeCookieConsent(page);
});

test('safe trade invite shows the trade and both ways on', async ({ page }) => {
  const calls = await mockPeek(page, { body: TRADE });
  const response = await page.goto(`/trade/${TRADE_ID}#k=${TOKEN}`);

  // Private link: the server marks it noindex, and the first HTML says nothing about the trade.
  expect(response?.status()).toBe(200);
  expect(response?.headers()['x-robots-tag']).toContain('noindex');
  const firstHtml = (await response?.text()) ?? '';
  expect(firstHtml).toContain('<title>Safe trade on Jokuh</title>');
  expect(firstHtml).toContain('You were invited to a Safe trade on Jokuh');
  expect(firstHtml).not.toContain(TRADE_ID);

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Maya Lin invited you to a Safe trade');
  await expect(page).toHaveTitle('Safe trade on Jokuh');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);

  await expect(page.getByText('A thing', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: TRADE.title })).toBeVisible();
  await expect(page.getByText('Strap and lens cap')).toBeVisible();
  await expect(page.getByText('Up to 2 changes')).toBeVisible();
  await expect(page.getByText('Test money', { exact: true })).toBeVisible();
  await expect(page.getByText('Test money for now')).toHaveCount(0);
  await expect(page.getByText(/^Due /)).toBeVisible();
  await expect(page.getByText('You lock the money. It is held, not sent.')).toBeVisible();

  const open = page.getByRole('link', { name: 'Open in Jokuh' });
  await expect(open).toHaveAttribute('href', `jokuh://trade/${TRADE_ID}?k=${TOKEN}`);
  await expect(page.getByRole('link', { name: 'Get Jokuh' })).toHaveAttribute('href', '/?get=1');
  await expect(page.getByText('New here? Get Jokuh, then open this link again.')).toBeVisible();

  // The invite code goes in the POST body only, never in a URL.
  expect(calls).toHaveLength(1);
  expect(calls[0]!.body).toEqual({ trade_id: TRADE_ID, invite_token: TOKEN });
  expect(calls[0]!.url).not.toContain(TOKEN);
  expect(page.url()).not.toContain('?');

  // Phone sized targets.
  for (const link of [open, page.getByRole('link', { name: 'Get Jokuh' })]) {
    const box = await link.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
  }
});

test('safe trade invite says not available when the answer is no or the call fails', async ({ page }) => {
  await mockPeek(page, { status: 500, body: { message: 'boom' } });
  await page.goto(`/trade/${TRADE_ID}#k=${TOKEN}`);

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This trade is not available.');
  await expect(page.getByText('It may have been taken, called off, or the link is incomplete.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Get Jokuh' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open in Jokuh' })).toHaveCount(0);
});

test('safe trade invite does not call for a bad id or a missing code', async ({ page }) => {
  const calls = await mockPeek(page, { body: TRADE });

  await page.goto(`/trade/not-a-uuid#k=${TOKEN}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This trade is not available.');

  await page.goto(`/trade/${TRADE_ID}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This trade is not available.');

  expect(calls).toHaveLength(0);
});
