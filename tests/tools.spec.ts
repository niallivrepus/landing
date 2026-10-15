import { expect, test, type Page, type Route } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { PDFDocument } from 'pdf-lib';

/**
 * jokuh.com/tools: prerendered tool pages (`scripts/prerender-tools.ts`) hydrated by the slim tools entry.
 * In-browser conversions run for real; the `tool-jobs` server API is mocked (jokuh-live docs/jokuh-tools-plan.md).
 */

const TOOL_JOBS = '**/functions/v1/tool-jobs';
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET, POST, PUT, OPTIONS',
};

async function readDownload(page: Page, click: () => Promise<void>) {
  const [download] = await Promise.all([page.waitForEvent('download'), click()]);
  const path = await download.path();
  return { name: download.suggestedFilename(), bytes: readFileSync(path!) };
}

test('the /tools grid renders every category and filters by search', async ({ page }) => {
  await page.goto('/tools');
  await expect(page).toHaveTitle('Free file converter and tools — no sign-up, no ads | Jokuh');
  await expect(page.getByRole('heading', { level: 1, name: 'Free file tools' })).toBeVisible();
  for (const name of ['Popular', 'Video and audio', 'Images', 'PDF', 'Spreadsheets and data', 'Files', 'Utilities']) {
    await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
  }
  // Every registry SEO page once in its category, plus the Popular row.
  const registry = JSON.parse(readFileSync('src/data/tools-registry.json', 'utf8')) as { tools: { seo?: unknown[] }[] };
  const pageCount = registry.tools.reduce((sum, tool) => sum + (tool.seo?.length ?? 0), 0);
  const popularCount = await page.getByRole('heading', { level: 2, name: 'Popular' }).locator('xpath=..').getByTestId('tool-tile').count();
  expect(popularCount).toBeGreaterThan(0);
  await expect(page.getByTestId('tool-tile')).toHaveCount(pageCount + popularCount);

  await page.getByTestId('tools-search').fill('heic');
  await expect(page.getByRole('heading', { level: 2, name: /^\d+ tools?$/ })).toBeVisible();
  const tiles = page.getByTestId('tool-tile');
  await expect(tiles.first()).toBeVisible();
  for (const text of await tiles.allTextContents()) expect(text.toLowerCase()).toContain('heic');

  await tiles.filter({ hasText: 'HEIC to JPG converter' }).click();
  await expect(page).toHaveURL(/\/tools\/heic-to-jpg$/);
  await expect(page.getByRole('heading', { level: 1, name: 'HEIC to JPG converter' })).toBeVisible();
  await expect(page).toHaveTitle('HEIC to JPG converter — Free, no sign-up | Jokuh');
});

test('HEIC to JPG has its title, H1, meta and JSON-LD in the raw HTML (no JS)', async ({ request }) => {
  const res = await request.get('/tools/heic-to-jpg');
  expect(res.status()).toBe(200);
  const html = await res.text();
  expect(html).toContain('<title>HEIC to JPG converter — Free, no sign-up | Jokuh</title>');
  expect(html).toMatch(/<h1[^>]*>HEIC to JPG converter<\/h1>/);
  expect(html).toContain('<link rel="canonical" href="https://www.jokuh.com/tools/heic-to-jpg" />');
  expect(html).toMatch(/<meta name="description" content="Convert HEIC images to JPG\.[^"]+" \/>/);
  expect(html).toContain('<meta property="og:url" content="https://www.jokuh.com/tools/heic-to-jpg" />');
  expect(html).toContain('How to convert HEIC to JPG');
  expect(html).toContain('Are my files private?');
  // The homepage crawler copy must not leak into tool pages.
  expect(html).not.toContain('Your mind. Your machine.');

  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]!));
  const byType = Object.fromEntries(blocks.map((b) => [b['@type'], b]));
  expect(byType.SoftwareApplication).toMatchObject({
    name: 'HEIC to JPG converter',
    url: 'https://www.jokuh.com/tools/heic-to-jpg',
    offers: { price: '0' },
  });
  expect(byType.FAQPage.mainEntity.length).toBeGreaterThanOrEqual(4);
  expect(byType.FAQPage.mainEntity[0]).toMatchObject({ '@type': 'Question', acceptedAnswer: { '@type': 'Answer' } });
  expect(byType.BreadcrumbList.itemListElement.map((i: { name: string }) => i.name)).toEqual(['Jokuh', 'Tools', 'HEIC to JPG converter']);

  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('<loc>https://www.jokuh.com/tools/heic-to-jpg</loc>');
  expect(sitemap).toContain('<loc>https://www.jokuh.com/tools</loc>');

  expect((await request.get('/tools/not-a-real-tool')).status()).toBe(404);
});

test('PNG to JPG converts a real PNG in the browser and offers a download', async ({ page }) => {
  let serverCalls = 0;
  await page.route(TOOL_JOBS, (route) => {
    serverCalls += 1;
    return route.abort();
  });
  await page.goto('/tools/png-to-jpg');
  await expect(page.getByRole('heading', { level: 1, name: 'PNG to JPG converter' })).toBeVisible();

  // A real 64×48 PNG with a transparent half, made by the browser's encoder.
  const pngBase64 = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 48;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0066ff';
    ctx.fillRect(0, 0, 32, 48);
    const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = '';
    bytes.forEach((b) => (binary += String.fromCharCode(b)));
    return btoa(binary);
  });
  await page.getByTestId('tool-file-input').setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: Buffer.from(pngBase64, 'base64') });
  await expect(page.getByTestId('tool-where')).toHaveText('On this device');
  await page.getByTestId('tool-run').click();
  await expect(page.getByTestId('tool-done')).toBeVisible();

  const { name, bytes } = await readDownload(page, () => page.getByTestId('tool-download').first().click());
  expect(name).toBe('logo.jpg');
  expect([...bytes.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
  expect(serverCalls).toBe(0);
});

test('merge-pdf merges two PDFs in the browser', async ({ page }) => {
  const make = async (pages: number) => {
    const doc = await PDFDocument.create();
    for (let i = 0; i < pages; i++) doc.addPage([300, 400]).drawText(`Page ${i + 1}`, { x: 40, y: 300, size: 24 });
    return Buffer.from(await doc.save());
  };
  await page.goto('/tools/merge-pdf');
  await page.getByTestId('tool-file-input').setInputFiles([
    { name: 'a.pdf', mimeType: 'application/pdf', buffer: await make(1) },
    { name: 'b.pdf', mimeType: 'application/pdf', buffer: await make(2) },
  ]);
  await expect(page.getByTestId('tool-files').locator('.tl-file')).toHaveCount(2);
  await page.getByTestId('tool-run').click();
  await expect(page.getByTestId('tool-done')).toBeVisible();
  const { name, bytes } = await readDownload(page, () => page.getByTestId('tool-download').first().click());
  expect(name).toBe('merged.pdf');
  const merged = await PDFDocument.load(bytes);
  expect(merged.getPageCount()).toBe(3);
});

test('a server tool page runs the tool-jobs flow (mocked API)', async ({ page }) => {
  const actions: string[] = [];
  let statusPolls = 0;
  let uploaded = 0;
  await page.route(TOOL_JOBS, async (route: Route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    expect(request.headers()['apikey']).toBeTruthy();
    expect(request.headers()['authorization']).toBeUndefined();
    const body = request.postDataJSON() as { action: string; tool?: string; to?: string; files?: { name: string; bytes: number }[] };
    actions.push(body.action);
    const json = (data: unknown, status = 200) => route.fulfill({ status, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify(data) });
    if (body.action === 'create') {
      expect(body).toMatchObject({ tool: 'video-to-audio', to: 'mp3', options: { bitrate: '192k' } });
      expect(body.files).toEqual([{ name: 'clip.mp4', bytes: 2048, mime: 'video/mp4' }]);
      return json({ job_id: 'job-1', job_token: 'token-1', uploads: [{ name: 'clip.mp4', url: 'https://storage.mock.test/upload/clip.mp4?token=x' }], expires_at: '2026-10-15T12:00:00Z' });
    }
    if (body.action === 'start') return json({ status: 'running' });
    if (body.action === 'status') {
      statusPolls += 1;
      if (statusPolls === 1) return json({ status: 'running', progress: 40, stage: 'Converting' });
      return json({ status: 'done', progress: 100, output: { name: 'clip.mp3', mime: 'audio/mpeg', bytes: 4, url: 'https://storage.mock.test/out/clip.mp3' } });
    }
    return json({ error: 'unknown' }, 400);
  });
  await page.route('https://storage.mock.test/**', async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    if (request.method() === 'PUT') {
      uploaded += request.postDataBuffer()?.length ?? 0;
      return route.fulfill({ status: 200, headers: CORS, body: '{}' });
    }
    return route.fulfill({ status: 200, headers: { ...CORS, 'content-type': 'audio/mpeg' }, body: Buffer.from([0x49, 0x44, 0x33, 0x04]) });
  });

  await page.goto('/tools/mp4-to-mp3');
  await expect(page.getByRole('heading', { level: 1, name: 'MP4 to MP3 converter' })).toBeVisible();
  await page.getByTestId('tool-file-input').setInputFiles({ name: 'clip.mp4', mimeType: 'video/mp4', buffer: Buffer.alloc(2048, 1) });
  await expect(page.getByTestId('tool-where')).toHaveText('Jokuh server · deleted within 1 hour');
  await page.getByTestId('tool-run').click();
  await expect(page.getByTestId('tool-progress')).toContainText(/Converting/);
  await expect(page.getByTestId('tool-done')).toBeVisible({ timeout: 15_000 });
  expect(actions).toEqual(['create', 'start', 'status', 'status']);
  expect(uploaded).toBe(2048);

  const { name, bytes } = await readDownload(page, () => page.getByTestId('tool-download').first().click());
  expect(name).toBe('clip.mp3');
  expect([...bytes]).toEqual([0x49, 0x44, 0x33, 0x04]);
});

test('a server tool says so in one line when the API is unavailable', async ({ page }) => {
  await page.route(TOOL_JOBS, (route) =>
    route.request().method() === 'OPTIONS'
      ? route.fulfill({ status: 204, headers: CORS })
      : route.fulfill({ status: 404, headers: { ...CORS, 'content-type': 'application/json' }, body: '{"error":"not found"}' }),
  );
  await page.goto('/tools/compress-pdf');
  await page.getByTestId('tool-file-input').setInputFiles({ name: 'big.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%%EOF\n') });
  await page.getByTestId('tool-run').click();
  await expect(page.getByTestId('tool-error')).toContainText("The conversion server isn't available right now.");
});
