import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { createApp } from "../src/app.js";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoPackage = JSON.parse(fs.readFileSync(path.join(repoRoot, "package.json"), "utf8"));
const expectedBody = { name: repoPackage.name, version: repoPackage.version };

let server;
let base;

before(async () => {
  server = createApp();
  await new Promise((resolve) => server.listen(0, resolve));
  base = `http://localhost:${server.address().port}`;
});

after(() => new Promise((resolve) => server.close(resolve)));

test("ST-2: GET /version returns 200, JSON content type and only name and version", async () => {
  const res = await fetch(`${base}/version`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "application/json");
  assert.deepEqual(await res.json(), expectedBody);
});

test("ST-2: POST /version is handled as an unsupported request (404 today, no 405 rule)", async () => {
  const res = await fetch(`${base}/version`, { method: "POST" });
  assert.equal(res.status, 404);
  assert.deepEqual(await res.json(), { error: "Not found" });
});

test("ST-2: HEAD /version is handled as an unsupported request (404 today, no 405 rule)", async () => {
  const res = await fetch(`${base}/version`, { method: "HEAD" });
  assert.equal(res.status, 404);
});

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.unref();
    probe.on("error", reject);
    probe.listen(0, () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

/** Starts `node src/index.js` in `dir` on `port` and resolves once it reports it is listening. */
function startChild(dir, port) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["src/index.js"], {
      cwd: dir,
      env: { ...process.env, PORT: String(port) },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stderr = "";
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        child.kill();
        reject(new Error(`child did not start: ${stderr}`));
      }
    }, 10_000);
    child.stdout.on("data", (chunk) => {
      if (!settled && String(chunk).includes("listening")) {
        settled = true;
        clearTimeout(timer);
        resolve(child);
      }
    });
    child.stderr.on("data", (chunk) => (stderr += chunk));
    child.on("exit", (code) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error(`child exited with ${code}: ${stderr}`));
      }
    });
  });
}

test("ST-2: GET /version keeps the startup values after package.json changes and is removed", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "version-copy-"));
  let child;
  try {
    fs.cpSync(path.join(repoRoot, "src"), path.join(dir, "src"), { recursive: true });
    const copiedPackage = path.join(dir, "package.json");
    fs.copyFileSync(path.join(repoRoot, "package.json"), copiedPackage);

    const port = await freePort();
    child = await startChild(dir, port);
    const url = `http://localhost:${port}/version`;

    const first = await fetch(url);
    const firstBody = await first.text();
    assert.equal(first.status, 200);

    fs.writeFileSync(
      copiedPackage,
      JSON.stringify({ ...repoPackage, name: "changed-name", version: "9.9.9" }),
    );
    const second = await fetch(url);
    const secondBody = await second.text();

    fs.rmSync(copiedPackage);
    const third = await fetch(url);
    const thirdBody = await third.text();

    assert.equal(second.status, 200);
    assert.equal(third.status, 200);
    assert.equal(secondBody, firstBody);
    assert.equal(thirdBody, firstBody);
    assert.deepEqual(JSON.parse(firstBody), expectedBody);
  } finally {
    if (child && child.exitCode === null) {
      const exited = new Promise((resolve) => child.once("exit", resolve));
      child.kill();
      await exited;
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
