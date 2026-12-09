import assert from "node:assert/strict";
import { test } from "node:test";
import { injectRouteMeta } from "../server/static-middleware";
import { resolveRouteMeta } from "../src/data/route-meta";

const ID = "3f2b8c1e-7a4d-4e9b-9c55-0d1e2f3a4b5c";

test("safe trade links get one generic title and a canonical without the trade id", () => {
  const meta = resolveRouteMeta(`/trade/${ID}`);
  assert.equal(meta.title, "Safe trade on Jokuh");
  assert.equal(meta.description, "You were invited to a Safe trade on Jokuh");
  assert.equal(meta.canonical, "https://www.jokuh.com/trade");
});

test("the SPA shell for a safe trade link never carries the trade id", () => {
  const shell = [
    "<title>Home</title>",
    '<link rel="canonical" href="https://www.jokuh.com/" />',
    '<meta name="description" content="x" />',
    '<meta property="og:title" content="x" />',
    '<meta property="og:description" content="x" />',
    '<meta property="og:url" content="x" />',
  ].join("\n");
  const html = injectRouteMeta(shell, `/trade/${ID}`);
  assert.match(html, /<title>Safe trade on Jokuh<\/title>/);
  assert.match(html, /og:description" content="You were invited to a Safe trade on Jokuh"/);
  assert.match(html, /og:url" content="https:\/\/www\.jokuh\.com\/trade"/);
  assert.ok(!html.includes(ID));
});
