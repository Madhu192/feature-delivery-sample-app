import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadAppInfo } from "./app-info.js";
import { handleFaq } from "./faq.js";

// Read once at module load, so a bad or missing package.json stops startup
// before anything listens. The error is not caught on purpose.
const appInfo = loadAppInfo(
  path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "package.json"),
);
const versionBody = JSON.stringify(appInfo);

/** Creates the HTTP server. Features from the POC are added here. */
export function createApp() {
  return http.createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");

    if (req.method === "GET" && url.pathname === "/version") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(versionBody);
      return;
    }

    if (req.method === "GET" && url.pathname === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok" }));
      return;
    }

    if (req.method === "GET" && url.pathname === "/") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(
        "<!doctype html><title>Sample app</title><h1>Sample app</h1>" +
          '<section><h2>Need help?</h2><p>Email us at <a href="mailto:support@example.com">support@example.com</a></p>' +
          "<p>Support hours: Monday to Friday, 9 am to 6 pm IST</p></section>" +
          '<footer><p><a href="/health">System status</a></p><p>© 2026 Sample app</p></footer>',
      );
      return;
    }

    if (req.method === "GET" && url.pathname === "/about") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(
        "<!doctype html><title>About</title><h1>About</h1>" +
          "<p>This sample app is used to demo AI-assisted feature delivery.</p>" +
          '<a href="/">Back to home</a>',
      );
      return;
    }

    if (req.method === "GET" && url.pathname === "/faq") return handleFaq(res);

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not found" }));
  });
}
