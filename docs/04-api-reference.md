# 4. API Reference

- **Base URL (dev):** `http://localhost:5000` (`PORT` default 5000)
- **Format:** JSON requests and responses (`Content-Type: application/json`)
- **Auth:** cookie `sessionId` (set by login/signup). Browser clients must send `credentials: "include"` (fetch) / `withCredentials: true` (axios).
- **CORS:** only `CLIENT_ORIGIN` (default `http://localhost:5173`).
- **Body limit:** 10 KB.
- **Rate limits:** all `/api/*` → 100 req / 5 min / IP; `/api/auth/*` additionally 20 req / 15 min / IP. Responses include `RateLimit` headers (draft-8 format), not the legacy `X-RateLimit-*`.

## Endpoint index

| Method | Path | Auth | Purpose |
|--------|------|:----:|---------|
| GET | `/health/server` | no | Liveness |
| GET | `/health/db` | no | Database connectivity |
| POST | `/api/auth/signup` | no | Create account and log in |
| POST | `/api/auth/login` | no | Log in |
| GET | `/api/auth/getMe` | session | Current user and profile |
| POST | `/api/auth/logout` | no* | Destroy session |
| PATCH | `/api/auth/me` | yes | Update profile |
| GET | `/api/products` | no | List products (summary fields) |
| GET | `/api/products/search?search=` | no | Search by name |
| GET | `/api/products/:id` | no | Product detail |
| GET | `/api/cart` | yes | Get (or create) cart |
| POST | `/api/cart/add` | yes | Add one unit of a product |
| PATCH | `/api/cart/update` | yes | Increase/decrease quantity |
| DELETE | `/api/cart/remove` | yes | Remove a product line |
| DELETE | `/api/cart` | yes | Empty the cart |

\* `logout` has no `isAuthenticated` guard; it simply destroys whatever session exists.

---

## Health

### `GET /health/server`
`200`
```json
{ "status": "alive", "timestamp": "2026-12-08T10:00:00.000Z" }
```

### `GET /health/db`
Pings MongoDB (`admin().ping()`).

`200` `{ "status": "healthy", "database": "connected" }`
`503` `{ "status": "unhealthy", "database": "disconnected" }`

---

## Auth

### `POST /api/auth/signup`
Body:
```json
{ "name": "Asha Rao", "email": "asha@example.com", "password": "secret123" }
```
| Field | Rules |
|-------|-------|
| name | trimmed, 2–50 chars |
| email | valid email |
| password | 6–72 chars (72 = bcrypt's byte limit) |

`201`
```json
{ "success": true, "message": "Signup successful",
  "user": { "id": "665f...", "name": "Asha Rao", "email": "asha@example.com" } }
```
Also sets the session cookie (the user is logged in immediately).

Errors: `400` validation, `409` `Email already registered`, `500`.

### `POST /api/auth/login`
Body: `{ "email": "...", "password": "..." }`

`200` `{ success, message: "Login successful", user: { id, email, name } }` + cookie.
Errors: `400` validation, `401` `Invalid email or password`, `500` `Login failed. Please try again.`

### `GET /api/auth/getMe`
Used by the SPA on load to restore login state.

`200`
```json
{ "success": true, "userId": "665f...",
  "userData": { "id": "...", "email": "...", "name": "...",
                "address": "", "phone": "", "city": "", "state": "", "pincode": "" } }
```
Errors: `401` `Not authenticated`, `500`.

### `POST /api/auth/logout`
`200` `{ success: true, message: "Logged out successfully" }`; session destroyed server-side and cookie cleared.
`500` `Logout failed` if the store errors.

### `PATCH /api/auth/me` (auth required)
Body: any subset of `name, email, address, phone, city, state, pincode`. Unknown fields are ignored.

Manual checks (no Zod schema on this route):
- at least one allowed field present, else `400 No fields provided for update`
- `name`/`email` must not be blank
- `phone` must match `/^[6-9]\d{9}$/` (Indian 10-digit mobile)

`200` `{ success, message: "Profile updated successfully", user }` (password excluded)
Errors: `400`, `401`, `409 Email is already registered`, `500`.

---

## Products

### `GET /api/products`
Returns **all** products (no pagination), only the fields `name price image category rating` (plus `_id`).

`200` `{ "success": true, "products": [ { "_id": "...", "name": "...", "price": 2499, "image": "...", "category": "...", "rating": 4.5 } ] }`

### `GET /api/products/search?search=<text>`
`search`: 1–100 chars after trim. Case-insensitive regex match on `name`. Returns full documents.

`200` `{ success, products: [...] }`; `400` on empty/too-long query.

### `GET /api/products/:id`
`id` must be a 24-hex Mongo ObjectId, else `400 Invalid product ID`.

`200` `{ success, product: { ...all fields... } }`
`500` `Failed to fetch product details` (**also returned when the product does not exist**; see known issues).

---

## Cart (all require login)

Cart shape returned everywhere:
```json
{ "_id": "...", "user": "665f...",
  "items": [ { "product": { "_id": "...", "name": "...", "price": 2499, "...": "..." }, "quantity": 2 } ],
  "createdAt": "...", "updatedAt": "..." }
```
`product` is populated with the full product document (except `clear`, see below).

| Endpoint | Body | Behaviour | Errors |
|----------|------|-----------|--------|
| `GET /api/cart` | none | Returns cart; creates an empty one if none | 401, 500 |
| `POST /api/cart/add` | `{ productId }` | +1 if line exists, else new line with quantity 1 | 400 `Product not found`, validation |
| `PATCH /api/cart/update` | `{ productId, action: "increase"\|"decrease" }` | ±1; line is deleted if quantity reaches 0 | 400 `Cart not found` / `Product not found in cart` |
| `DELETE /api/cart/remove` | `{ productId }` | Deletes the whole line | 400 `Product not found in cart` |
| `DELETE /api/cart` | none | Empties `items` | 400 `Cart not found` |

`productId` format: 24 hex characters, validated by `validators/cart.validator.ts`.

Note: `DELETE` requests carry a JSON body here (`/remove`). Some HTTP clients/proxies drop bodies on DELETE, so make sure the client sends it.

`DELETE /api/cart` returns the cart **without** `populate` (items empty anyway).

---

## Common error shapes

```json
{ "success": false, "message": "Not authenticated" }
```
Rate limited (`429`):
```json
{ "success": false, "message": "Too many requests. Please try again later." }
```
