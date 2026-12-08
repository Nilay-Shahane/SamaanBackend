# 1. Overview

## Purpose

A backend API for a small e-commerce storefront. It provides:

- **User accounts**: signup, login, logout, "who am I", profile update.
- **Product catalogue**: list, detail, name search (public).
- **Shopping cart**: one cart per user; add, change quantity, remove, clear (login required).
- **Operational endpoints**: liveness and database health checks.

There is **no** ordering/checkout, payment, admin/product-write API, or file upload in this codebase. Products must be inserted into MongoDB by some other means (seed script, Compass, etc.).

## Tech stack

| Concern | Choice | Notes |
|---------|--------|-------|
| Runtime | Node.js, TypeScript | Run with `tsx` (dev dependency); no build/start scripts defined yet |
| Web framework | Express `^5` | Async handlers' rejected promises are forwarded to the error pipeline in v5 |
| Database | MongoDB via Mongoose `^9` | Pool 2–10 connections |
| Validation | Zod `^4` | Request validation + env validation |
| Auth | `express-session` cookie sessions | Server-side session, cookie holds only the session id |
| Password hashing | `bcryptjs` (cost 12) | `bcrypt` is also listed in `package.json` but unused |
| Security headers | `helmet` | Defaults |
| CORS | `cors` | Single allowed origin, credentials enabled |
| Rate limiting | `express-rate-limit` | In-memory counters |
| Logging | `pino` / `pino-http` / `pino-pretty` | `morgan` is in dependencies but not used |
| Config | `dotenv` + Zod schema | Fails fast on bad config |

## Folder layout

```
src/
├── server.ts              # App assembly, middleware order, startup, signal handlers
├── shutdown.ts            # Graceful shutdown (close HTTP, disconnect Mongo)
├── sample.ts              # Leftover "TS working" smoke file
├── config/
│   ├── env.ts             # Zod-validated environment variables
│   ├── database.ts        # Mongo connect with retry + backoff + event logging
│   └── sessions.ts        # express-session configuration
├── routes/                # URL → middleware chain → controller wiring
│   ├── health.routes.ts
│   ├── user.routes.ts     # mounted at /api/auth
│   ├── product.routes.ts
│   └── cart.routes.ts
├── controllers/           # HTTP layer: read req, call service, shape response + status
│   ├── health.controller.ts
│   ├── user.controller.ts
│   ├── product.controller.ts
│   └── cart.controller.ts
├── services/              # Business logic + DB access
│   ├── health.service.ts
│   ├── user.service.ts
│   ├── product.service.ts
│   └── cart.service.ts
├── models/                # Mongoose schemas/models
│   ├── user.model.ts
│   ├── product.model.ts
│   └── cart.model.ts
├── middlewares/
│   ├── auth.middleware.ts       # isAuthenticated
│   ├── ratelimit.middleware.ts  # apiLimiter, authLimiter
│   └── validate.middleware.ts   # Zod adapter
├── validators/            # Zod schemas per feature
│   ├── auth.validators.ts
│   ├── product.validator.ts
│   └── cart.validator.ts
└── types/
    └── express-session.d.ts     # Adds userId to SessionData
```

## Naming conventions (observed)

- `*.routes.ts`, `*.controller.ts`, `*.service.ts`, `*.model.ts`, `*.middleware.ts`.
- Validators are named inconsistently: `auth.validators.ts` (plural) vs `cart.validator.ts` / `product.validator.ts` (singular).
- Controllers mix `export async function` and `export const x = async () =>` styles.

## Standard response envelope

Almost every JSON response follows:

```json
{ "success": true,  "...payload": "..." }
{ "success": false, "message": "human readable error" }
```

Exceptions: the `/health/*` endpoints return `{ status, ... }` without `success`.
