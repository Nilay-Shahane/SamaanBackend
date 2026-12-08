# 2. Architecture

## Style

A classic **layered (N-tier) monolith**, organised by technical layer first and feature second:

```
Routes  →  Middlewares  →  Controllers  →  Services  →  Models  →  MongoDB
(wiring)   (cross-cutting)   (HTTP)        (business)    (schema)
```

## Component diagram

```mermaid
flowchart TB
    Client["Browser SPA<br/>(CLIENT_ORIGIN, default :5173)"]

    subgraph Express["Express 5 app (server.ts)"]
        direction TB
        MW["Global middleware<br/>helmet · cors · json(10kb) · pino-http · session"]
        RL1["apiLimiter on /api<br/>100 req / 5 min"]
        RL2["authLimiter on /api/auth<br/>20 req / 15 min"]

        subgraph Routers
            RH["/health"]
            RA["/api/auth"]
            RP["/api/products"]
            RC["/api/cart<br/>+ isAuthenticated"]
        end

        VAL["validate(zodSchema)"]
        CTRL["Controllers"]
        SVC["Services"]
        MOD["Mongoose Models<br/>User · Product · Cart"]
    end

    Mongo[("MongoDB")]
    Mem[("Session store<br/>(default MemoryStore, in process)")]

    Client -->|"HTTP + sessionId cookie"| MW
    MW --> RL1 --> Routers
    RL1 --> RL2 --> RA
    Routers --> VAL --> CTRL --> SVC --> MOD --> Mongo
    MW -. "read/write session" .-> Mem
```

## Layer responsibilities

| Layer | Allowed to | Must not |
|-------|-----------|----------|
| **Routes** | Map method + path to middleware chain and controller | Contain logic |
| **Middlewares** | Cross-cutting concerns: auth gate, validation, rate limiting | Touch the DB |
| **Validators** | Describe the valid shape of `body`, `params`, `query` (Zod) | Perform side effects |
| **Controllers** | Read `req`, call services, choose HTTP status, shape JSON, manage session | Talk to Mongoose directly (observed: they don't) |
| **Services** | Business rules, DB queries, throw `Error` on failure | Know about `req`/`res` |
| **Models** | Schema, field-level constraints, indexes | Business workflows |
| **Config** | Env parsing, DB connection, session setup | Be imported by models |

## Dependency direction

```mermaid
flowchart LR
    routes --> controllers --> services --> models
    routes --> middlewares --> validators
    server --> routes
    server --> config
    controllers -. "session only" .-> express-session
    services --> models
    config.sessions --> config.env
    config.database --> config.env
```

Dependencies point inward only. Services never import controllers, and models never import services.

## Cross-cutting concerns

| Concern | Where | Mechanism |
|---------|-------|-----------|
| Authentication | `middlewares/auth.middleware.ts` | Checks `req.session.userId` |
| Input validation | `middlewares/validate.middleware.ts` + `validators/*` | Zod `safeParse({body, params, query})` |
| Rate limiting | `middlewares/ratelimit.middleware.ts` | Two named limiters |
| Logging | `server.ts` (`pino-http`) | One log line per request; `req`/`res` bodies hidden |
| Config validation | `config/env.ts` | Zod; throws on startup if invalid |
| Error handling | Each controller | Local `try/catch`; **no global error middleware** |

## Feature slices

Each feature touches the same five files, which makes it easy to add a new one by copying the pattern:

| Feature | Route | Controller | Service | Model | Validator |
|---------|-------|-----------|---------|-------|-----------|
| Auth/User | `user.routes` | `user.controller` | `user.service` | `user.model` | `auth.validators` |
| Product | `product.routes` | `product.controller` | `product.service` | `product.model` | `product.validator` |
| Cart | `cart.routes` | `cart.controller` | `cart.service` | `cart.model` | `cart.validator` |
| Health | `health.routes` | `health.controller` | `health.service` | none | none |

## Runtime topology

Single Node process, single MongoDB. State that lives **in the process**:

1. Session data (default `MemoryStore`)
2. Rate-limit counters (`express-rate-limit` memory store)

Consequence: it works correctly as **one instance**. Running several instances behind a load balancer needs shared stores (see `10-known-issues-and-roadmap.md`).

## Adding a new feature (recipe)

1. Model in `models/x.model.ts`.
2. Zod schemas in `validators/x.validator.ts` (wrap in `{ body | params | query }`).
3. Service functions in `services/x.service.ts` (throw `Error` with clear messages).
4. Controllers in `controllers/x.controller.ts` (try/catch, map errors to status codes).
5. Router in `routes/x.routes.ts`: `validate(schema)` before the controller.
6. Mount in `server.ts`, adding `isAuthenticated` if private.
