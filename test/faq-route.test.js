import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";

// Integration tests for GET /faq (ST-1 to ST-5). Only the new route is
// covered here; the existing test files are not edited.

let server;
let base;

before(async () => {
  server = createApp();
  await new Promise((resolve) => server.listen(0, resolve));
  base = `http://localhost:${server.address().port}`;
});

after(() => new Promise((resolve) => server.close(resolve)));

test("GET /faq is public, returns 200 HTML with no redirect, and has the approved content", async () => {
  // No credentials, cookies or session are sent. redirect: "manual" makes any 3xx fail the test.
  const res = await fetch(`${base}/faq`, { redirect: "manual" });
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type") ?? "", /^text\/html/);

  const html = await res.text();

  assert.equal((html.match(/<h1>/g) ?? []).length, 1);
  assert.match(html, /<h1>Frequently asked questions<\/h1>/);

  assert.match(html, /<title>Frequently asked questions<\/title>/);

  assert.equal((html.match(/<dt>/g) ?? []).length, 3);
  assert.ok(
    html.includes(
      "<dt>How do I contact support?</dt>" +
        "<dd>Email support@example.com, Monday to Friday, 9 am to 6 pm IST.</dd>" +
        "<dt>How do I check if the app is up?</dt>" +
        "<dd>Open the System status link at the bottom of the home page.</dd>" +
        "<dt>What is this app?</dt>" +
        "<dd>A sample app used to demo AI-assisted feature delivery.</dd>",
    ),
  );

  assert.equal((html.match(/<a /g) ?? []).length, 1);
  assert.match(html, /<a href="\/">Back to home<\/a>/);

  assert.doesNotMatch(html, /<style/i);
  assert.doesNotMatch(html, /\sstyle=/i);
  assert.doesNotMatch(html, /rel="stylesheet"/i);
  assert.doesNotMatch(html, /mailto:/i);
});

test("GET / still returns the home page with the System status link", async () => {
  const res = await fetch(`${base}/`);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /Sample app/);
  assert.match(html, /<a href="\/health">System status<\/a>/);
});
