# 9. Design Decisions

Each record: context, decision, consequences. "Evidence" points to the code. Reasons are inferred from the code and its comments; confirm with the author where it matters.

---

## ADR-001: Layered architecture (routes → controllers → services → models)
- **Context:** Small team/solo project that should be easy to extend.
- **Decision:** Separate HTTP concerns (controllers) from business logic and data access (services).
- **Evidence:** No controller imports a model; services have no `req`/`res`.
- **Consequences:** + Services are unit-testable without HTTP. + Predictable place for every change. − Some boilerplate for simple CRUD. − Services throw plain `Error`, and controllers pick status codes by message or by blanket (see ADR-010).

## ADR-002: Cookie sessions instead of JWT
- **Context:** First-party SPA talking to its own API.
- **Decision:** `express-session` with an httpOnly cookie; session holds only `userId`.
- **Evidence:** `config/sessions.ts`, `types/express-session.d.ts` (comment sketches MemoryStore key/value).
- **Consequences:** + Instant logout/revocation (destroy server data). + Token never exposed to JS. + No token refresh logic. − Needs a **shared persistent store** to scale or survive restarts. − Needs CORS `credentials: true` and the client must send cookies. − CSRF considerations (mitigated with `sameSite: lax`).

## ADR-003: Default MemoryStore for sessions (for now)
- **Decision:** No `store` configured, which was probably chosen for development simplicity.
- **Consequences:** Every restart logs everyone out; not safe for production or multiple instances; express-session warns about this. Marked as work to do (`#TODO` in `express-session.d.ts`).
- **Recommended replacement:** `connect-mongo` (reuses existing Mongo, no new infra) or Redis.

## ADR-004: Zod for validation, applied via one generic middleware
- **Decision:** `validate(schema)` parses `{body, params, query}` together, so one schema can validate any combination. Env vars are validated with Zod as well.
- **Consequences:** + Uniform 400 responses with the first issue message. + Types and rules in one place. − Only the **first** error is reported. − The parsed (trimmed/coerced) result is **not written back** to `req`, so controllers read raw input. The Mongoose schema (`trim`, `lowercase`) compensates for user fields.

## ADR-005: bcryptjs, cost 12, 72-char max
- **Decision:** Pure-JS bcrypt (no native build), strong cost, cap input at bcrypt's limit.
- **Consequences:** + No node-gyp issues across OSes. − Slower than native `bcrypt` (which is also installed but unused; pick one).

## ADR-006: Identical error for bad email and bad password
- **Decision:** Both cases throw `"Invalid email or password"`.
- **Why:** Avoid telling attackers which emails are registered.
- **Trade-off:** Signup still reveals existing emails (409), which is a common accepted UX trade-off.

## ADR-007: Regenerate session on login and signup
- **Decision:** `session.regenerate()` then set `userId` then `save()` (all promisified and awaited).
- **Why:** Prevent session fixation; `save()` guarantees persistence before the response so the next request is authenticated.

## ADR-008: Server starts only after the database connects, with retry + jitter
- **Decision:** `connectDB()` retries 3 times with exponential backoff and random jitter, otherwise exits with code 1.
- **Consequences:** + Fail-fast under orchestration (the platform restarts it). + Never serves half-working. − Total wait before giving up is only about 3 s plus timeouts; an orchestrator restart loop is the real retry.

## ADR-009: Two rate limiters with different budgets
- **Decision:** Broad (100/5 min) on `/api`, strict (20/15 min) on `/api/auth`.
- **Why:** Protect login/signup from brute force without throttling normal browsing.
- **Consequences:** Auth routes count against both; `getMe` shares the strict budget (see issues). In-memory counters limit this to one instance.

## ADR-010: Error handling inside each controller (no global handler)
- **Decision:** Every controller wraps in `try/catch` and builds its own JSON.
- **Consequences:** + Explicit, local. − Duplicated code, inconsistent status codes (e.g. not-found as 500/400), raw `error.message` sometimes leaked, and anything thrown outside a `try` (e.g. `checkDB` is protected only because the service swallows errors) falls to Express's default HTML error. Recommendation: add typed errors (`NotFoundError`, `ConflictError`) plus one `errorHandler` middleware.

## ADR-011: Cart as one document per user with embedded line items
- **Decision:** `Cart { user (unique), items[{product, quantity}] }`; products referenced and populated on read.
- **Why:** The cart is always read and written as a whole; embedding lines avoids joins/transactions. Unique index enforces one cart per user.
- **Consequences:** + Simple, atomic per-document writes. + Price always current. − No price snapshot; deleted products appear as `null`. − Read-modify-write pattern means two concurrent requests could overwrite each other's change (Mongoose array versioning reduces but doesn't remove this). Atomic operators (`$inc`, positional `$`) would be safer.

## ADR-012: Lazy cart creation
- **Decision:** A cart is created the first time it is read or added to (`getCart`, `addToCart`), not at signup.
- **Consequences:** + No empty carts for users who never shop. − `update/remove/clear` before any read throw `Cart not found` (400).

## ADR-013: Product list returns a trimmed projection with `.lean()`
- **Decision:** `GET /api/products` selects 5 fields and returns plain objects; detail returns everything.
- **Why:** Smaller payloads and faster serialization on the listing page.
- **Consequence:** No pagination yet, so cost grows with catalogue size.

## ADR-014: `/search` registered before `/:id`
- **Why:** Express matches in order; otherwise `"search"` would be parsed as an id and fail ObjectId validation.

## ADR-015: Fail-fast configuration
- **Decision:** `env.ts` throws when required variables are missing/invalid.
- **Why:** Misconfiguration is caught at boot, not at first use.

## ADR-016: Profile update uses an explicit field whitelist
- **Decision:** Only 7 named fields are copied from `req.body` into `updates`.
- **Why:** Prevents mass assignment (e.g. someone sending `password` or `_id`). Combined with `$set` + `runValidators`.
- **Gap:** Validation is hand-written rather than Zod, and email format is not re-validated on change.

## ADR-017: Rich-session identity = just `userId`
- **Decision:** Store only the id in the session; load profile on demand (`getMe`).
- **Why:** Session stays small and can never hold stale profile data.

## ADR-018: Helmet + strict CORS + small body limit as baseline hardening
- **Decision:** Cheap, high-value defaults applied globally before any route logic.
