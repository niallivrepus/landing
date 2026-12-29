import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { injectRouteMeta } from "../server/static-middleware";
import { isHiddenRoute } from "../src/config/hidden-routes";
import { resolveRouteMeta } from "../src/data/route-meta";

const shell = readFileSync("index.html", "utf8");
const sitemap = readFileSync("public/sitemap.xml", "utf8");
for (const path of ["/news", "/events", "/off-grid"]) {
  test(path + " has public HTML before JavaScript runs", () => {
    assert.equal(isHiddenRoute(path + "/"), false);
    const html = injectRouteMeta(shell, path + "/");
    const meta = resolveRouteMeta(path);
    assert.ok(html.includes('rel="canonical" href="' + meta.canonical + '"'));
    assert.ok(html.includes('property="og:url" content="' + meta.canonical + '"'));
    assert.ok(html.includes('name="twitter:image" content="' + meta.image + '"'));
    assert.ok(existsSync("public" + new URL(meta.image).pathname));
    assert.ok(sitemap.includes("<loc>" + meta.canonical + "</loc>"));
    assert.equal(html.match(/<h1\b/g)?.length, 1);
    assert.doesNotMatch(html, /Your mind\. Your machine\.|127\.0\.0\.1|localhost:/);
    assert.notEqual(meta.title, resolveRouteMeta("/").title);
  });
}
test("only the new news index is exposed", () => {
  for (const path of ["/news/draft", "/newsroom", "/journal", "/journal/private"]) assert.ok(isHiddenRoute(path));
  const news = injectRouteMeta(shell, "/news");
  assert.match(news, /href="\/events"/);
  assert.match(news, /href="\/off-grid"/);
});

test("off-grid guide is readable without JavaScript and connects to Events", () => {
  const page = injectRouteMeta(shell, "/off-grid");
  for (const topic of ["Bitchat", "Meshtastic", "sovereign communication", 'href="/events"']) {
    assert.ok(page.includes(topic));
  }
});
