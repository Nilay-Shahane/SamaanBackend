# 7. Security

## Controls in place

| Area | Control | Where |
|------|---------|-------|
| Transport headers | `helmet()` defaults (CSP, HSTS, noSniff, frameguard, etc.) | `server.ts` |
| Cross-origin | CORS limited to one origin, credentials allowed | `server.ts` |
| Request size | JSON body capped at 10 KB | `server.ts` |
| Brute force | `authLimiter` 20/15 min on `/api/auth/*`; `apiLimiter` 100/5 min on `/api/*` | `ratelimit.middleware.ts` |
| Passwords | bcrypt cost 12, 72-char cap, `select:false` | `user.service.ts`, `user.model.ts` |
| Account enumeration | Identical login error for both failure modes | `user.service.ts` |
| Session fixation | `regenerate()` on login and signup | `user.controller.ts` |
| Cookie theft via XSS | `httpOnly` | `sessions.ts` |
| CSRF (partial) | `sameSite: "lax"` | `sessions.ts` |
| Input validation | Zod schemas, ObjectId regex | `validators/*` |
| Mass assignment | Profile update whitelists fields explicitly; password cannot be changed there | `user.controller.ts` |
| NoSQL injection | IDs validated as 24-hex strings; Zod enforces strings for credentials | validators |
| Config secrets | Loaded from `.env` (git-ignored); startup fails if missing | `env.ts`, `.gitignore` |
| Error leakage | Login/signup return generic 500 messages | `user.controller.ts` |

## Threat-by-threat view

| Threat | Status | Notes |
|--------|:------:|-------|
| Credential stuffing | Partly mitigated | Limit is per IP, in memory; no per-account lockout |
| Session hijack on the network | **Open** | `cookie.secure` is not set; must be `true` behind HTTPS in production |
| Session store loss / scale-out | **Open** | MemoryStore; also leaks memory over time under load |
| CSRF | Mostly mitigated | Lax cookies block cross-site POST/PATCH/DELETE from other sites; no CSRF tokens; same-site subdomains still trusted |
| Regex DoS / regex injection in search | **Open** | User text is passed as a regex (`$regex: search`); needs escaping (`#TODO` in code) |
| Rate limiting behind a reverse proxy | **Open** | `trust proxy` not set, so all users may share the proxy's IP |
| Weak password policy | Open | Minimum is 6 characters; message says 8 |
| XSS | Out of scope for API | JSON only; frontend must escape. CSP from helmet is of limited value for a JSON API |
| Information disclosure | Minor | Product detail route returns `error.message` to client; several cart/product handlers return raw `error.message` |

## Rate limiting details

```
apiLimiter   windowMs 5 min   limit 100   mounted on /api
authLimiter  windowMs 15 min  limit 20    mounted on /api/auth
standardHeaders "draft-8"   legacyHeaders false
```
- A request to `/api/auth/*` counts against **both** limiters.
- `GET /api/auth/getMe` (called on every SPA load) shares the 20/15 min budget with login/signup. A busy page or many refreshes could lock a real user out of logging in.
- Counters are per process and reset on restart.

## Production hardening checklist

- [ ] `cookie.secure = true` (and `app.set("trust proxy", 1)` behind a proxy)
- [ ] Persistent session store (Mongo via `connect-mongo`, or Redis)
- [ ] Strong `SESSION_SECRET` (long random; currently only min 6 chars enforced)
- [ ] Escape regex or use a text index for search
- [ ] Shared rate-limit store if running more than one instance
- [ ] Separate, more lenient limiter for `getMe`
- [ ] Global error handler that never leaks internals
- [ ] Zod validation for `PATCH /api/auth/me`
- [ ] `npm audit` and dependency cleanup (remove unused `bcrypt`, `morgan`)
- [ ] HTTPS-only deployment, HSTS
