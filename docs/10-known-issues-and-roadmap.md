# 10. Known Issues, Inconsistencies & Roadmap

Everything below was found by reading the code. Severity: **High** = fix before production, **Med** = correctness/UX, **Low** = cleanliness.

## Bugs and correctness

| # | Sev | Where | Issue | Suggested fix |
|---|-----|-------|-------|---------------|
| 1 | High | `types/express-session.d.ts` | Ends with a stray `#TODO;` line, which is not valid TypeScript (hidden only because `skipLibCheck` skips `.d.ts` files). | Replace with `// TODO` or delete |
| 2 | High | `config/sessions.ts` | No `store` (MemoryStore) and no `cookie.secure` | `connect-mongo`/Redis store; `secure: NODE_ENV==="production"`; `app.set("trust proxy", 1)` |
| 3 | High | `product.service.ts` `searchProductsService` | User input is used as a raw regex (`#TODO`). Regex injection / ReDoS, and special characters like `(` cause 500 | Escape: `search.replace(/[.*+?^${}()\|[\]\\]/g, "\\$&")`, or use a text index |
| 4 | Med | `auth.validators.ts` | Password rule is `.min(6)` but message says "at least 8" | Pick one (8+ recommended) and align message |
| 5 | Med | `product.controller.ts` | `getProductDetails` throws `"Product not found"` but the controller returns **500** | Return 404 for not found |
| 6 | Med | `ratelimit.middleware.ts` / `server.ts` | `getMe` (called on each page load) counts toward the 20/15 min auth limit | Mount `getMe` outside `authLimiter` or give it its own limiter |
| 7 | Med | `cart.service.ts` | Read-modify-write on `items` can lose updates under concurrent requests | Use atomic `$inc` / `$push` / `$pull` with positional operator |
| 8 | Med | `cart.service.ts` `clearCart` | Returns the cart unpopulated, unlike the other cart functions (harmless while empty) | Keep as is or populate for consistency |
| 9 | Med | `user.controller.ts` `updateProfileController` | No Zod schema; email format not validated; `name`/`email` assumed strings (`.trim()` on non-string would throw → 500) | Add `updateProfileSchema` and use `validate()` |
| 10 | Med | `validate.middleware.ts` | Parsed output is discarded; controllers use raw `req.body` (Zod `.trim()` has no effect on what is stored; Mongoose compensates for some fields) | Assign parsed values back (`req.body = result.data.body`) |
| 11 | Med | `user.controller.ts` `checkAuthSession` | Session for a deleted user returns 500 | Destroy session and return 401 |
| 12 | Med | `cart.controller.ts` | Service "not found" errors map to 400; unexpected DB errors also become 400 (only `getCart` is 500) | Typed errors + global handler |
| 13 | Med | `shutdown.ts` | No forced-exit timeout; keep-alive connections can block shutdown | `setTimeout(() => process.exit(1), 10_000).unref()` |
| 14 | Low | `cart.service.ts` `updateCartQuantity` | Duplicate nested `if (item.quantity <= 0)` check | Remove the inner check |
| 15 | Low | `auth.middleware` vs `updateProfileController` | Controller re-checks `userId` after the middleware already did | Remove redundancy |
| 16 | Low | `server.ts` | Mixed import styles: some `./config/database.js`, others extensionless | Pick one convention |
| 17 | Low | `package.json` | Both `bcrypt` and `bcryptjs` installed (only `bcryptjs` used); `morgan` / `@types/morgan` unused; no `dev`/`start`/`build` scripts; `"main": "index.js"` doesn't exist | Remove unused; add scripts |
| 18 | Low | `src/sample.ts` | Leftover smoke-test file | Delete |
| 19 | Low | `server.ts` | `pino-pretty` always on; app logs use `console.*` instead of the pino logger | Use `req.log` / a shared logger; JSON logs in production |
| 20 | Low | `package.json` | Version numbers like `typescript ^7`, `mongoose ^9`, `@types/node ^26` should be verified against what is actually installable in your registry/lockfile | Run `npm ls` / `npm outdated` |
| 21 | Low | Naming | `auth.validators.ts` vs `cart.validator.ts`; mixed function/arrow exports | Standardise |

## Open `#TODO`s in the code

| File | TODO |
|------|------|
| `config/database.ts` | "review these options" (pool sizes, timeouts) |
| `config/sessions.ts` | `sameSite` "revision" |
| `types/express-session.d.ts` | bare `#TODO;` |
| `validators/auth.validators.ts` | "check auth beautify frontend" |
| `services/cart.service.ts` | TODO above `addToCart` |
| `services/product.service.ts` | TODO on the regex search |

## Feature gaps

- No order/checkout/payment flow
- No product create/update/delete or admin role
- No pagination, sorting, or filtering on products
- No password change / reset / email verification
- No stock/inventory field, so the cart can't check availability
- No automated tests (`npm test` is the placeholder)
- No Dockerfile / CI configuration in the archive
- No API documentation format (OpenAPI) beyond `04-api-reference.md`

## Suggested roadmap

**Phase 1: make it production-safe**
1. Persistent session store + `cookie.secure` + `trust proxy`
2. Escape/replace regex search
3. Global error handler with typed errors (404/409/400)
4. Fix auth-limiter vs `getMe`
5. Add `dev` / `start` / `build` scripts, remove unused dependencies

**Phase 2: correctness & quality**
6. Zod schema for profile update; write parsed data back in `validate`
7. Atomic cart operations
8. Unit tests for services (Vitest/Jest + mongodb-memory-server), integration tests with supertest
9. Proper structured logging and request ids

**Phase 3: product features**
10. Pagination, sorting, category filter, text index on `name`/`tags`/`description`
11. Orders + price snapshot at checkout, stock tracking
12. Admin role and product management endpoints
13. Password reset and email verification
14. OpenAPI spec generated from the Zod schemas

## How to keep these docs current

Update the relevant file in the same PR as the code change: new endpoint → `04`; schema change → `05`; new env var → `08`; a notable "why" → add an ADR to `09`.
