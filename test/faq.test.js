import { test } from "node:test";
import assert from "node:assert/strict";
import { renderFaqPage, handleFaq } from "../src/faq.js";

// Unit tests for the FAQ renderer and handler (ST-1, ST-2, ST-3, ST-4).
// The approved wording is hard-coded on purpose, so an accidental edit to
// the content constant fails these tests.

function fakeRes() {
  return {
    status: null,
    headers: null,
    body: null,
    writeHead(status, headers) {
      this.status = status;
      this.headers = headers;
    },
    end(body) {
      this.body = body;
    },
  };
}

test("rendered page has a non-empty title and exactly one h1 with the approved heading", () => {
  const html = renderFaqPage();
  assert.match(html, /<title>Frequently asked questions<\/title>/);
  assert.equal((html.match(/<title>[^<]+<\/title>/g) ?? []).length, 1);
  assert.equal((html.match(/<h1>/g) ?? []).length, 1);
  assert.match(html, /<h1>Frequently asked questions<\/h1>/);
  assert.match(html, /<html lang="en">/);
});

test("three questions and answers appear in approved order with exact text", () => {
  const html = renderFaqPage();
  assert.equal((html.match(/<dt>/g) ?? []).length, 3);
  assert.equal((html.match(/<dd>/g) ?? []).length, 3);
  assert.ok(
    html.includes(
      "<dl>" +
        "<dt>How do I contact support?</dt>" +
        "<dd>Email support@example.com, Monday to Friday, 9 am to 6 pm IST.</dd>" +
        "<dt>How do I check if the app is up?</dt>" +
        "<dd>Open the System status link at the bottom of the home page.</dd>" +
        "<dt>What is this app?</dt>" +
        "<dd>A sample app used to demo AI-assisted feature delivery.</dd>" +
        "</dl>",
    ),
    "dl must hold each dt immediately followed by its dd, in approved order",
  );
});

test("exactly one 'Back to home' link with href '/'", () => {
  const html = renderFaqPage();
  assert.equal((html.match(/<a /g) ?? []).length, 1);
  assert.match(html, /<p><a href="\/">Back to home<\/a><\/p>/);
});

test("markup has no style element, style attribute, stylesheet link or mailto", () => {
  const html = renderFaqPage();
  assert.doesNotMatch(html, /<style/i);
  assert.doesNotMatch(html, /\sstyle=/i);
  assert.doesNotMatch(html, /rel="stylesheet"/i);
  assert.doesNotMatch(html, /mailto:/i);
});

test("handler returns 200 text/html and makes no external call", () => {
  const originalFetch = globalThis.fetch;
  let externalCalls = 0;
  globalThis.fetch = () => {
    externalCalls += 1;
    throw new Error("unexpected external call");
  };
  try {
    const res = fakeRes();
    handleFaq(res);
    assert.equal(res.status, 200);
    assert.equal(res.headers["Content-Type"], "text/html; charset=utf-8");
    assert.equal(res.body, renderFaqPage());
  } finally {
    globalThis.fetch = originalFetch;
  }
  assert.equal(externalCalls, 0);
});
