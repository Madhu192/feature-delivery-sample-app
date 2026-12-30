import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";

// Covers ST-1 to ST-4 of the "About page" feature (REQ-1 to REQ-6, REQ-8).

let server;
let base;

before(async () => {
  server = createApp();
  await new Promise((resolve) => server.listen(0, resolve));
  base = `http://localhost:${server.address().port}`;
});

after(() => new Promise((resolve) => server.close(resolve)));

test("GET /about is public, returns 200 HTML with no redirect, and has the approved content", async () => {
  // redirect: "manual" so any 3xx from /about fails the test instead of being followed.
  const res = await fetch(`${base}/about`, { redirect: "manual" });
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type") ?? "", /^text\/html/);

  const html = await res.text();

  // Exactly one h1 with the text "About".
  assert.equal((html.match(/<h1>/g) ?? []).length, 1);
  assert.match(html, /<h1>About<\/h1>/);

  // A single paragraph with the exact approved sentence.
  assert.equal((html.match(/<p>/g) ?? []).length, 1);
  assert.match(html, /<p>This sample app is used to demo AI-assisted feature delivery\.<\/p>/);

  // A real anchor with the text "Back to home" and href "/".
  assert.match(html, /<a href="\/">Back to home<\/a>/);

  // Exactly one title, set to "About".
  assert.equal((html.match(/<title>/g) ?? []).length, 1);
  assert.match(html, /<title>About<\/title>/);
});
