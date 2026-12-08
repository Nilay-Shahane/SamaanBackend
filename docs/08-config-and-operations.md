# 8. Configuration & Operations

## Environment variables (`config/env.ts`)

Validated once at import time with Zod. If anything is invalid, the process logs the issues and throws `Environment validation failed` (fail fast).

| Variable | Required | Default | Rule |
|----------|:--------:|---------|------|
| `PORT` | no | `5000` | positive integer (coerced from string) |
| `MONGODB_URI` | **yes** | none | non-empty string |
| `SESSION_SECRET` | **yes** | none | min 6 chars (use 32+ random chars in practice) |
| `CLIENT_ORIGIN` | no | `http://localhost:5173` | valid URL; used for CORS |

Also read directly (not validated): `NODE_ENV` (only in the logout cookie-clear options).

Example `.env`:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/shop
SESSION_SECRET=change-me-to-a-long-random-string
CLIENT_ORIGIN=http://localhost:5173
NODE_ENV=development
```
`.env` is git-ignored; `.env.example` is explicitly allowed by `.gitignore` (but is not in the zip).

## Running locally

`package.json` has no `dev`/`start`/`build` scripts, only a placeholder `test`. Because `tsx` is installed:

```bash
npm install
npx tsx src/server.ts            # run
npx tsx watch src/server.ts      # run with reload
npx tsc --noEmit                 # type-check only
```
Recommended scripts to add:
```json
"scripts": {
  "dev": "tsx watch src/server.ts",
  "typecheck": "tsc --noEmit"
}
```

## Startup sequence (`server.ts`)

```mermaid
flowchart TD
    A[Import env.ts] -->|invalid| X1[throw: env validation failed]
    A --> B[Build Express app + middleware + routes]
    B --> C[startServer]
    C --> D[connectDB with retries]
    D -->|3 failures| X2[log error, process.exit 1]
    D -->|success| E[app.listen PORT]
    E --> F[Server running]
```

Important detail: the HTTP server only starts **after** the database connects, so the API never accepts traffic without a DB.

## Database connection (`config/database.ts`)

| Setting | Value |
|---------|-------|
| `serverSelectionTimeoutMS` | 5000 |
| `minPoolSize` / `maxPoolSize` | 2 / 10 |
| Max attempts | 3 |
| Backoff | `1000 * 2^(attempt-1)` ms + random 0–500 ms jitter (≈1 s, ≈2 s) |

Event listeners log `connected`, `disconnected`, `reconnected`, `error`. After the initial connection, the Mongo driver handles reconnection itself.

Jitter prevents several instances from retrying in lockstep.

## Graceful shutdown (`shutdown.ts`)

Triggered by `SIGTERM` (orchestrators, `docker stop`) and `SIGINT` (Ctrl+C).

```mermaid
sequenceDiagram
    participant OS
    participant P as Process
    participant H as HTTP server
    participant M as Mongo
    OS->>P: SIGTERM / SIGINT
    P->>H: server.close()
    Note over H: stops accepting new connections,<br/>waits for in-flight requests
    H-->>P: callback(error?)
    P->>M: mongoose.disconnect()
    M-->>P: done
    P->>P: log "Graceful shutdown complete"
```
Behaviours worth knowing:
- Sets `process.exitCode = 1` on errors but never calls `process.exit()`. The process exits naturally once handles close.
- No forced-exit timeout: a hanging keep-alive connection can delay shutdown indefinitely.
- If `server` is `undefined` (signal during startup), nothing happens (`server?.close`).

## Health checks

| Endpoint | Use for | Checks |
|----------|---------|--------|
| `/health/server` | Liveness probe | Process responds |
| `/health/db` | Readiness probe | `mongoose.connection.db.admin().ping()` |

Both are unauthenticated and not rate limited (mounted outside `/api`).

## Logging

`pino-http` logs each request with timing. `pino-pretty` is configured as a **transport in all environments**; in production you would normally emit raw JSON and drop pretty-printing. Application logs use `console.*`, not the pino logger.

## TypeScript configuration highlights (`tsconfig.json`)

| Option | Effect |
|--------|--------|
| `strict` | Full strict mode |
| `noUncheckedIndexedAccess` | `arr[0]` is `T \| undefined`, forcing checks (visible in `result.error.issues[0]?.message`) |
| `exactOptionalPropertyTypes` | `undefined` can't be assigned to optional props unless declared |
| `verbatimModuleSyntax` | Requires `import type` for types (the code follows this) |
| `module/target: esnext` | Modern output; `outDir` is commented out |
| `package.json "type": "commonjs"` | Mixed with `esnext` modules. Works under `tsx`, but a production build needs consistent settings |
