import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";

// Covers ST-1 and ST-2 of the "Contact support section" feature (REQ-1 to REQ-6).

let server;
let html;

before(async () => {
  server = createApp();
  await new Promise((resolve) => server.listen(0, resolve));
  const res = await fetch(`http://localhost:${server.address().port}/`);
  html = await res.text();
});

after(() => new Promise((resolve) => server.close(resolve)));

test("TC-1: the 'Need help?' h2 follows the main h1 directly", () => {
  const h1 = html.indexOf("<h1>Sample app</h1>");
  const h2 = html.indexOf("<h2>Need help?</h2>");
  assert.notEqual(h1, -1);
  assert.notEqual(h2, -1);
  // Only the h1 closing tag sits between the heading and the section.
  assert.equal(html.slice(h1 + "<h1>Sample app</h1>".length).startsWith("<section><h2>Need help?</h2>"), true);
  assert.equal(h2 > h1, true);
});

test("TC-2: support hours text is exact", () => {
  assert.match(html, /<p>Support hours: Monday to Friday, 9 am to 6 pm IST<\/p>/);
  assert.equal(html.split("Support hours:").length - 1, 1);
});

test("TC-5: email line text is exact, with a space before the address", () => {
  assert.match(
    html,
    /<p>Email us at <a href="mailto:support@example\.com">support@example\.com<\/a><\/p>/,
  );
});

test("TC-7: link target is exactly mailto:support@example.com with no query string", () => {
  // Scoped to the "Need help?" section; the footer adds its own /health link.
  const start = html.indexOf("<section>");
  const end = html.indexOf("</section>") + "</section>".length;
  const hrefs = [...html.slice(start, end).matchAll(/<a href="([^"]*)"/g)].map((m) => m[1]);
  assert.deepEqual(hrefs, ["mailto:support@example.com"]);
});

test("TC-3 / NFR-3 / NFR-4: the section adds no scripts, assets, styles or classes", () => {
  const start = html.indexOf("<section>");
  const end = html.indexOf("</section>") + "</section>".length;
  const section = html.slice(start, end);
  assert.doesNotMatch(section, /<script|<link|<style|<img|class=|style=|tabindex|on[a-z]+=/i);
});
