# 6. Authentication & Sessions

## Model: server-side sessions with a cookie

The server keeps the session data; the browser only holds an opaque id.

```
Browser cookie:   sessionId=s%3Aabc123...  (signed with SESSION_SECRET)
Server store:     "abc123..." → { cookie: {httpOnly, originalMaxAge}, userId: "665f..." }
```

Typing: `types/express-session.d.ts` augments `SessionData` with `userId?: string`, so `req.session.userId` is type-checked.

## Session configuration (`config/sessions.ts`)

| Option | Value | Meaning |
|--------|-------|---------|
| `name` | `sessionId` | Cookie name (avoids the default `connect.sid` fingerprint) |
| `secret` | `env.SESSION_SECRET` | Signs the cookie so it cannot be forged |
| `resave` | `false` | Don't re-save unchanged sessions |
| `saveUninitialized` | `false` | No session/cookie for visitors who never log in |
| `cookie.httpOnly` | `true` | JavaScript can't read the cookie (limits XSS theft) |
| `cookie.sameSite` | `"lax"` | Cookie not sent on cross-site sub-requests (CSRF mitigation); marked `#TODO: revision` |
| `cookie.maxAge` | 24 h | Absolute expiry, not sliding |
| `cookie.secure` | **not set** | Cookie is sent over plain HTTP too (see issues) |
| `store` | **not set** → `MemoryStore` | Sessions vanish on restart; not for production |

## Flows

### Signup
```mermaid
sequenceDiagram
    participant C as Client
    participant API as /api/auth/signup
    participant DB as MongoDB
    C->>API: {name,email,password}
    API->>API: Zod validation
    API->>DB: User.findOne({email})
    alt exists
        API-->>C: 409 Email already registered
    end
    API->>API: bcrypt.hash(password, 12)
    API->>DB: User.create
    API->>API: session.regenerate()
    API->>API: session.userId = id; session.save()
    API-->>C: 201 {user} + Set-Cookie
```
Two layers guard duplicates: the explicit `findOne` check (friendly message) and the unique index (Mongo error `11000`, caught and mapped to 409) which protects against the race between two simultaneous signups.

### Login
Described step by step in `03-request-lifecycle.md`. Key points:

- Same generic error for unknown email and wrong password.
- `regenerate()` before setting `userId`, so an attacker-planted pre-login session id is discarded (session fixation defence).
- `save()` awaited before responding, so an immediately following request finds the session.

### Session check (`GET /api/auth/getMe`)
Reads `req.session.userId`, loads the user, returns profile. This is how the SPA restores state after a page refresh. A deleted user with a still-valid session yields `500 User not found`.

### Logout
`session.destroy()` removes server data, then `res.clearCookie("sessionId", { httpOnly, secure: NODE_ENV==="production", sameSite:"lax" })`.

### Route protection
```ts
// middlewares/auth.middleware.ts
if (!req.session.userId) return res.status(401).json({ success:false, message:"Not authenticated" });
next();
```
Applied at mount time for the whole cart router: `app.use("/api/cart", isAuthenticated, cartRouter)`, and per-route on `PATCH /api/auth/me`. Controllers then use `req.session.userId!` safely.

**Authorisation model:** there are no roles. "Ownership" is implicit: every cart query filters by the session's `userId`, so a user can only touch their own cart. There is no admin concept.

## Password handling

- Hashed with `bcryptjs`, cost factor **12**.
- Validation caps password at **72** characters because bcrypt only uses the first 72 bytes.
- Hash is never selected by default and never returned (responses build explicit objects).

## Why sessions instead of JWT?
See `09-design-decisions.md` (ADR-002).
