import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { loadAppInfo } from "../src/app-info.js";

function withTempFile(contents, fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "app-info-"));
  const file = path.join(dir, "package.json");
  try {
    fs.writeFileSync(file, contents);
    return fn(file);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test("ST-1: returns exactly name and version, unchanged, dropping other fields", () => {
  withTempFile(
    JSON.stringify({ name: " my app ", version: "1.2.3-beta", private: true, scripts: {} }),
    (file) => {
      assert.deepEqual(loadAppInfo(file), { name: " my app ", version: "1.2.3-beta" });
    },
  );
});

test("ST-1: a missing file throws a Cannot read error naming the path", () => {
  const file = path.join(os.tmpdir(), "does-not-exist-" + process.pid, "package.json");
  assert.throws(() => loadAppInfo(file), (err) => {
    assert.match(err.message, /^Cannot read /);
    assert.ok(err.message.includes(file));
    return true;
  });
});

test("ST-1: invalid JSON throws a Cannot parse error naming the path", () => {
  withTempFile("{ not json", (file) => {
    assert.throws(() => loadAppInfo(file), (err) => {
      assert.match(err.message, /^Cannot parse /);
      assert.ok(err.message.includes(file));
      return true;
    });
  });
});

test("ST-1: a JSON null throws an Invalid error, not a TypeError", () => {
  withTempFile("null", (file) => {
    assert.throws(() => loadAppInfo(file), (err) => {
      assert.ok(!(err instanceof TypeError));
      assert.match(err.message, /^Invalid /);
      assert.ok(err.message.includes(file));
      return true;
    });
  });
});

const invalidCases = [
  ["name missing", { version: "1.0.0" }, "name"],
  ["name empty", { name: "", version: "1.0.0" }, "name"],
  ["name a number", { name: 42, version: "1.0.0" }, "name"],
  ["version missing", { name: "app" }, "version"],
  ["version empty", { name: "app", version: "" }, "version"],
  ["version a number", { name: "app", version: 1 }, "version"],
];

for (const [label, data, field] of invalidCases) {
  test(`ST-1: ${label} throws an Invalid error naming the field and path`, () => {
    withTempFile(JSON.stringify(data), (file) => {
      assert.throws(() => loadAppInfo(file), (err) => {
        assert.match(err.message, /^Invalid /);
        assert.ok(err.message.includes(file));
        assert.ok(err.message.includes(`"${field}" must be a non-empty string`));
        return true;
      });
    });
  });
}

test("ST-1: a whitespace-only name counts as non-empty and is returned unchanged", () => {
  withTempFile(JSON.stringify({ name: "   ", version: "1.0.0" }), (file) => {
    assert.deepEqual(loadAppInfo(file), { name: "   ", version: "1.0.0" });
  });
});
