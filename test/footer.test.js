import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";

// Covers ST-1 (REQ-1 to REQ-4, REQ-6, REQ-7) and ST-2 (REQ-5) of the homepage footer feature.

let server;
let base;
let html;
let footer;

before(async () => {
  server = createApp();
  await new Promise((resolve) => server.listen(0, resolve));
  base = `http://localhost:${server.address().port}`;
  const res = await fetch(`${base}/`);
  html = await res.text();
  const start = html.indexOf("<footer>");
  const end = html.indexOf("</footer>") + "</footer>".length;
  footer = start === -1 ? "" : html.slice(start, end);
});

after(() => new Promise((resolve) => server.close(resolve)));

test("TC-1: exactly one footer, after all content including 'Need help?', outside landmarks", () => {
  assert.equal(html.split("<footer").length - 1, 1);
  assert.equal(html.indexOf("<h2>Need help?</h2>") < html.indexOf("<footer>"), true);
  assert.equal(html.slice(html.indexOf("</footer>") + "</footer>".length), "");
  for (const tag of ["main", "article", "aside", "nav", "section"]) {
    const before = html.slice(0, html.indexOf("<footer>"));
    const opened = before.split(`<${tag}`).length - 1;
    const closed = before.split(`</${tag}>`).length - 1;
    assert.equal(opened, closed, `footer must not sit inside <${tag}>`);
  }
});

test("TC-2: footer holds only the System status link and the exact copyright text", () => {
  assert.equal(footer, '<footer><p><a href="/health">System status</a></p><p>© 2026 Sample app</p></footer>');
  assert.doesNotMatch(footer, /target=|class=|id=|style=|<script|<style|<link/i);
});

test("TC-3: signed-out homepage includes the footer and serves UTF-8", async () => {
  const res = await fetch(`${base}/`);
  assert.match(res.headers.get("content-type"), /charset=utf-8/i);
  const body = await res.text();
  assert.equal(body.includes('<footer><p><a href="/health">System status</a></p><p>© 2026 Sample app</p></footer>'), true);
});

test("TC-6 / NFR-3 / NFR-4: footer adds no resources and does not depend on /health", () => {
  assert.doesNotMatch(footer, /fetch|src=|href="(?!\/health")[^"]*"/);
});

test("TC-8 / REQ-5: signed-out /health is not redirected and not refused", async () => {
  const res = await fetch(`${base}/health`, { redirect: "manual" });
  assert.equal(res.status >= 300 && res.status < 400, false);
  assert.notEqual(res.status, 401);
  assert.notEqual(res.status, 403);
});
