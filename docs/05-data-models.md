# 5. Data Models

Database: MongoDB, accessed through Mongoose. Three collections: `users`, `products`, `carts`. All have `timestamps: true` (`createdAt`, `updatedAt`).

## ER diagram

```mermaid
erDiagram
    USER ||--o| CART : "has one"
    CART ||--o{ CART_ITEM : "embeds"
    PRODUCT ||--o{ CART_ITEM : "referenced by"

    USER {
        ObjectId _id
        string name
        string email UK
        string password "select:false, bcrypt hash"
        string address
        string phone
        string city
        string state
        string pincode
        date createdAt
        date updatedAt
    }
    PRODUCT {
        ObjectId _id
        string name
        string description
        number price
        string category
        string image
        string brand
        number rating
        number reviewsCount
        string[] tags
        date createdAt
        date updatedAt
    }
    CART {
        ObjectId _id
        ObjectId user FK "unique"
        CART_ITEM[] items
        date createdAt
        date updatedAt
    }
    CART_ITEM {
        ObjectId product FK
        number quantity "min 1"
    }
```

## `User` (`models/user.model.ts`)

| Field | Type | Constraints |
|-------|------|-------------|
| name | String | required, trimmed |
| email | String | required, **unique index**, lowercased, trimmed |
| password | String | required, `select: false` (never returned unless `.select("+password")`) |
| address, phone, city, state, pincode | String | optional, trimmed |

Why `select: false` on password: any normal `User.find*` is safe by default. Only `loginUser` opts in.

## `Product` (`models/product.model.ts`)

| Field | Type | Constraints |
|-------|------|-------------|
| name | String | required, trimmed, 3–100 chars |
| description | String | required, trimmed, 10–1000 chars |
| price | Number | required, min 1 |
| category | String | required, trimmed |
| image | String | required, trimmed (URL/path) |
| brand | String | required, trimmed |
| rating | Number | 0–5, default 0 |
| reviewsCount | Number | default 0, min 0 |
| tags | [String] | default `[]` |

No indexes are declared besides `_id`. Search is a regex scan on `name`.

## `Cart` (`models/cart.model.ts`)

| Field | Type | Constraints |
|-------|------|-------------|
| user | ObjectId → User | required, **unique** (one cart per user) |
| items | [CartItem] | default `[]` |
| items[].product | ObjectId → Product | required |
| items[].quantity | Number | required, min 1, default 1 |

`CartItem` uses `{ _id: false }` to avoid generating ids for each line; a line is identified by its `product` id.

### Why reference instead of embedding products?
The cart stores only `product` id + `quantity`, then uses `populate("items.product")` on read. Price/name are always current. The trade-off: if a product is deleted, the populated `product` becomes `null` in that cart line; if a price changes, carts silently reflect it (no price snapshot).

## Data access patterns

| Operation | Query |
|-----------|-------|
| Login | `User.findOne({email}).select("+password")` |
| Profile | `User.findById(id)` |
| Update profile | `findByIdAndUpdate(id, {$set}, {new:true, runValidators:true}).select("-password")` |
| Product list | `Product.find().select("name price image category rating").lean()` |
| Product detail | `Product.findById(id).lean()` |
| Search | `Product.find({name:{$regex, $options:"i"}})` |
| Cart read/write | `Cart.findOne({user})`, mutate array, `cart.save()`, `populate` |

`.lean()` returns plain objects (faster, no Mongoose document overhead) and is used on read-only product queries.

## Sessions (not in Mongo)

Sessions are **not** stored in these collections. Currently they live in the default in-memory store: key = session id, value = `{ cookie: {...}, userId }`.
