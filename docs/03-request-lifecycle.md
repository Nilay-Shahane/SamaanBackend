# 3. Request Lifecycle

## Middleware order (exactly as in `server.ts`)

| Order | Middleware | Effect |
|------:|-----------|--------|
| 1 | `helmet()` | Sets security headers |
| 2 | `cors({ origin: CLIENT_ORIGIN, credentials: true })` | Only the configured SPA origin may call with cookies; handles preflight |
| 3 | `express.json({ limit: "10kb" })` | Parses JSON bodies; rejects bodies over 10 KB |
| 4 | `pinoHttp(...)` | Request logging (pretty-printed, `req`/`res` fields omitted) |
| 5 | `sessionMiddleware` | Loads session from the `sessionId` cookie, if any |
| 6 | `app.use("/api", apiLimiter)` | 100 requests / 5 min per client IP for everything under `/api` |
| 7 | Routers (see below) | |

Router mounting:

```ts
app.use("/health",       healthRouter);
app.use("/api/auth",     authLimiter, authRouter);
app.use("/api/products", productRouter);
app.use("/api/cart",     isAuthenticated, cartRouter);
```

Note that `/health` is mounted outside `/api`, so it is **not** rate limited.

## Generic flow

```mermaid
sequenceDiagram
    participant C as Client
    participant E as Express globals
    participant R as Router
    participant V as validate()
    participant K as Controller
    participant S as Service
    participant M as MongoDB

    C->>E: HTTP request (+ cookie)
    E->>E: helmet, cors, json, log, session, rate limit
    E->>R: matched route
    R->>V: validate({body, params, query})
    alt invalid
        V-->>C: 400 {success:false, message: first issue}
    else valid
        V->>K: next()
        K->>S: call with plain values
        S->>M: query / save
        M-->>S: documents
        S-->>K: result or throw Error
        K-->>C: 2xx {success:true,...} or 4xx/5xx {success:false,message}
    end
```

## Walkthrough 1: `POST /api/auth/login`

1. Passes global middleware, `apiLimiter`, then `authLimiter`.
2. `validate(loginSchema)`: email must be a valid email, password non-empty.
3. `loginController`:
   1. `loginUser(email, password)` finds the user with `.select("+password")` (password is hidden by default), then runs `bcrypt.compare`.
   2. Wrong email **or** wrong password both throw `"Invalid email or password"` (prevents user enumeration) and the controller returns **401**.
   3. `req.session.regenerate()` creates a fresh session id (prevents session fixation).
   4. `req.session.userId = user.id`, then `req.session.save()` is awaited so the session is persisted before responding.
4. Response `200 { success, message, user: {id,email,name} }`; `Set-Cookie: sessionId=...; HttpOnly; SameSite=Lax; Max-Age=86400`.

## Walkthrough 2: `POST /api/cart/add`

```mermaid
sequenceDiagram
    participant C as Client
    participant A as isAuthenticated
    participant V as validate(addToCartSchema)
    participant K as addToCartController
    participant S as cart.service.addToCart
    participant DB as MongoDB

    C->>A: POST /api/cart/add {productId} + cookie
    A->>A: req.session.userId set?
    alt no
        A-->>C: 401 Not authenticated
    end
    A->>V: next()
    V->>V: productId matches /^[0-9a-fA-F]{24}$/
    V->>K: next()
    K->>S: addToCart(userId, productId)
    S->>DB: Product.findById
    S->>DB: Cart.findOne({user})
    Note over S,DB: Cart created lazily if missing
    S->>S: increment existing item or push new {product, quantity:1}
    S->>DB: cart.save()
    S->>DB: cart.populate("items.product")
    S-->>K: populated cart
    K-->>C: 200 {success, message, cart}
```

## Walkthrough 3: `GET /api/products/search?search=nike`

1. `validate(searchProductsSchema)` checks `query.search`: trimmed, 1–100 chars.
2. Controller reads `req.query.search`, calls `searchProductsService`.
3. Service runs `Product.find({ name: { $regex: search, $options: "i" } })` (case-insensitive substring/regex match on `name`).
4. Returns full product documents (not the trimmed list projection).

Route order matters: `/search` is declared **before** `/:id`, otherwise "search" would be treated as an id.

## Error mapping summary

| Source | Status | Body |
|--------|-------:|------|
| Zod validation failure | 400 | `{success:false, message:<first issue>}` |
| Not logged in (`isAuthenticated`) | 401 | `Not authenticated` |
| Bad credentials | 401 | `Invalid email or password` |
| Duplicate email (service check or Mongo error 11000) | 409 | `Email already registered` |
| Cart service errors (not found, bad id…) | 400 | `{message: error.message}` (except `getCart` → 500) |
| Product/search/other unexpected | 500 | generic or `error.message` |
| Rate limit hit | 429 | `Too many requests…` |
| Body > 10 KB | 413 | Express default error (not the JSON envelope) |
