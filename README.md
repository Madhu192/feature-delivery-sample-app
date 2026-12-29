# feature-delivery-sample-app

A tiny Node app (no dependencies) that the AI Feature Delivery POC hands features to.
A coding agent implements each feature as a pull request; CI runs the tests.

Requires Node.js 20 or later (CI runs on Node 22).

## Run it

```bash
npm start              # http://localhost:3000
PORT=4000 npm start    # or pick another port
```

## Endpoints

| Method | Path        | Response |
|--------|-------------|----------|
| GET    | `/`         | Home page with the "Sample app" heading |
| GET    | `/version`  | App name and version from `package.json`, e.g. `{"name":"feature-delivery-sample-app","version":"0.1.0"}` |
| GET    | `/health`   | `{"status":"ok"}` |

Any other path returns `404` with `{"error":"Not found"}`.

## Test it

```bash
npm test               # node:test, runs everything under test/
```

The tests cover the endpoints, app info loading, the last-updated date formatter and startup behaviour.

## How features arrive

Features are added through GitHub issues. Mentioning `@claude` in an issue comment starts the
Claude Code workflow in `.github/workflows/claude.yml`, which opens a pull request. The `ci.yml`
workflow then runs the tests on every pull request.
