import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Copies src/ into a temp directory, writes the given package.json beside it
 * and runs `node src/index.js` there. The process is killed after 10 s if it
 * does not exit on its own, so a timeout shows up as a signal, not a pass.
 *
 * `"type": "module"` is included in every variant that has a package.json,
 * because src/ uses ES module syntax. The missing-file variant has no
 * package.json, so Node decides the module type itself; that case is
 * checked only for the package.json error message.
 */
function runWithPackageJson(packageJsonContents) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "startup-"));
  try {
    fs.cpSync(path.join(repoRoot, "src"), path.join(dir, "src"), { recursive: true });
    if (packageJsonContents !== undefined) {
      fs.writeFileSync(path.join(dir, "package.json"), packageJsonContents);
    }
    const result = spawnSync(process.execPath, ["src/index.js"], {
      cwd: dir,
      encoding: "utf8",
      timeout: 10_000,
      env: { ...process.env, PORT: "0" },
    });
    return result;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function assertStartupFailed(result) {
  assert.equal(result.error, undefined, `spawn error: ${result.error}`);
  assert.equal(result.signal, null, "process was killed by the timeout instead of exiting");
  assert.notEqual(result.status, 0, "expected a non-zero exit code");
  assert.doesNotMatch(result.stdout + result.stderr, /listening/i, "server must not start listening");
}

const valid = (overrides) =>
  JSON.stringify({ type: "module", name: "app", version: "1.0.0", ...overrides });

test("ST-1: missing package.json stops startup and names package.json", () => {
  const result = runWithPackageJson(undefined);
  assertStartupFailed(result);
  assert.match(result.stderr, /package\.json/);
});

test("ST-1: invalid JSON stops startup and names package.json", () => {
  // Node may reject the file itself before the app runs, so only the file name is required.
  const result = runWithPackageJson("{ not json");
  assertStartupFailed(result);
  assert.match(result.stderr, /package\.json/);
});

test("ST-1: JSON null stops startup with an Invalid package.json error", () => {
  const result = runWithPackageJson("null");
  assertStartupFailed(result);
  assert.match(result.stderr, /Invalid .*package\.json/);
});

const invalidFieldCases = [
  ["name missing", '{"type":"module","version":"1.0.0"}', "name"],
  ["name empty", valid({ name: "" }), "name"],
  ["version missing", '{"type":"module","name":"app"}', "version"],
  ["version empty", valid({ version: "" }), "version"],
  ["version a number", valid({ version: 1 }), "version"],
];

for (const [label, contents, field] of invalidFieldCases) {
  test(`ST-1: ${label} stops startup with an Invalid package.json error`, () => {
    const result = runWithPackageJson(contents);
    assertStartupFailed(result);
    assert.match(result.stderr, /Invalid .*package\.json/);
    assert.ok(result.stderr.includes(`"${field}" must be a non-empty string`));
  });
}

test("ST-1: name a number stops startup and names package.json", () => {
  // Node rejects a non-string "name" in package.json itself
  // ("Invalid package config"), before any app code runs, so the app's own
  // message is never printed for this case. loadAppInfo is covered by its unit test.
  const result = runWithPackageJson(valid({ name: 42 }));
  assertStartupFailed(result);
  assert.match(result.stderr, /Invalid package config/);
  assert.match(result.stderr, /package\.json/);
});
