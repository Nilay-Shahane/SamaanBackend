# Backend Architecture Documentation

Documentation for the e-commerce backend (`backend-source.zip`): an **Express 5 + TypeScript + MongoDB (Mongoose)** REST API with session-cookie authentication, a product catalogue, and a per-user shopping cart.

## How to read these docs

| # | File | What it answers |
|---|------|-----------------|
| 1 | [01-overview.md](01-overview.md) | What is this system, tech stack, folder layout |
| 2 | [02-architecture.md](02-architecture.md) | Layers, components, diagrams, dependency rules |
| 3 | [03-request-lifecycle.md](03-request-lifecycle.md) | Exactly what happens to a request, step by step |
| 4 | [04-api-reference.md](04-api-reference.md) | Every endpoint: inputs, outputs, errors |
| 5 | [05-data-models.md](05-data-models.md) | MongoDB collections, fields, relationships |
| 6 | [06-auth-and-sessions.md](06-auth-and-sessions.md) | Signup, login, session cookies, protected routes |
| 7 | [07-security.md](07-security.md) | Security controls in place and their limits |
| 8 | [08-config-and-operations.md](08-config-and-operations.md) | Env vars, startup, DB retry, graceful shutdown, health checks |
| 9 | [09-design-decisions.md](09-design-decisions.md) | Why it is built this way (ADR style) |
| 10 | [10-known-issues-and-roadmap.md](10-known-issues-and-roadmap.md) | Bugs, inconsistencies, `#TODO`s, recommended next steps |

## 60-second summary

```
Client (React/Vite @ :5173)
   │  HTTP + cookie "sessionId"
   ▼
Express app ── helmet → cors → json(10kb) → pino-http → session → rate limit
   │
   ├── /health/*        (no auth)
   ├── /api/auth/*      (auth rate limiter; signup/login/getMe/logout/me)
   ├── /api/products/*  (public)
   └── /api/cart/*      (isAuthenticated required)
          │
          ▼
   routes → validate(zod) → controller → service → Mongoose model → MongoDB
```

## Conventions used in these docs

- Paths are relative to `src/`.
- Diagrams use [Mermaid](https://mermaid.js.org/) (renders on GitHub, GitLab, VS Code with a Mermaid extension, Obsidian).
- "Observed" means taken directly from the code. "Recommendation" means my suggestion, not something the code does today.
