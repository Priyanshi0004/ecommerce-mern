# Nova — MERN E-Commerce

A full-stack e-commerce store: product catalogue with search, filtering, sorting and pagination; JWT authentication; a server-persisted cart; and transactional checkout with order history.

**Stack:** MongoDB Atlas · Express 5 · React 19 (Vite) · Node 24 — JavaScript (ESM) throughout, plain CSS, no UI framework.

---

## Contents

- [Quick start](#quick-start)
- [Setting up MongoDB Atlas](#setting-up-mongodb-atlas)
- [Architecture](#architecture)
- [Design decisions worth explaining](#design-decisions-worth-explaining)
- [API reference](#api-reference)
- [Proving it works](#proving-it-works)
- [Troubleshooting](#troubleshooting)
- [Deploying](#deploying)
- [Honest scope](#honest-scope)

---

## Quick start

You need Node 18+ (built on 24) and a free MongoDB Atlas cluster.

```bash
# 1. Server
cd server
npm install
cp .env.example .env        # then edit .env — see below
npm run seed                # 16 products + a demo user
npm run dev                 # http://localhost:5050

# 2. Client (a second terminal)
cd client
npm install
npm run dev                 # http://localhost:5173
```

Open **http://localhost:5173**. Log in with the seeded demo account:

```
demo@example.com / Password123!
```

Generate your `JWT_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> **Two terminals is the intended setup.** The client is served by Vite on `:5173` and proxies `/api` and `/images` to the API on `:5050`.

---

## Setting up MongoDB Atlas

1. Create a free **M0** cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas).
2. **Database Access** → Add New Database User → **use "Autogenerate Secure Password"**.
   Do not hand-write a password. Characters like `@ : / ? # [ ]` must be percent-encoded in a connection string, and a `#` silently truncates the URI and produces a completely misleading error.
3. **Network Access** → Add IP Address → `0.0.0.0/0` (allow from anywhere).
   For a learning project this is a reasonable tradeoff — a database user and password are still required, the data is demo data, and a home IP usually rotates and would silently break the project a week later. It would **not** be acceptable in production, where you'd allowlist your server's static IP or use VPC peering.
4. **Connect** → Drivers → copy the connection string into `server/.env` as `MONGO_URI`.

**Add the database name.** Atlas gives you:

```
mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
```

You must insert `/ecommerce` before the `?`:

```
mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/ecommerce?retryWrites=true&w=majority
```

Without it, Mongo silently uses a database called `test`. Everything appears to work, and then you cannot find your data.

> Save `.env` as **UTF-8 without BOM** with **LF** line endings. A BOM makes the first key literally `﻿MONGO_URI`, so it reads as `undefined` while the file looks perfectly fine on screen. In VS Code, check the encoding indicator in the bottom-right status bar.

---

## Architecture

```
ecommerce-mern/
├── server/
│   ├── public/images/          16 product SVGs + placeholder (no external CDN)
│   └── src/
│       ├── server.js           entry point: connect, then listen
│       ├── app.js              builds the Express app (no side effects)
│       ├── config/             env.js (validates process.env, fails fast) · db.js
│       ├── models/             User · Product · Cart · Order
│       ├── controllers/        auth · product · cart · order
│       ├── routes/             one router per resource
│       ├── middleware/         requireAuth · validate · errorHandler
│       ├── validation/         zod schemas
│       ├── utils/              ApiError · token · cartView · escapeRegex
│       └── seed/               products.js (catalogue) · seed.js (runner)
└── client/
    ├── vite.config.js          proxies /api and /images → :5050
    └── src/
        ├── api/                client.js is the ONLY module that calls fetch
        ├── context/            AuthContext · CartContext
        ├── components/         Navbar · ProtectedRoute · ProductCard · …
        ├── pages/              ProductList · ProductDetail · Cart · Checkout · Orders · …
        └── styles/             variables.css (design tokens) · global.css
```

### Request flow

```
Browser (:5173)                Vite proxy            Express (:5050)          Atlas
   fetch('/api/cart')  ──────► /api/* → :5050  ────► requireAuth              │
   cookie: token=<JWT>                               reads httpOnly cookie    │
                                                     jwt.verify(signature)    │
                                                     Cart.findOne({user})  ───┤
   setCart(res.cart)   ◄──────────────────────────── canonical cart view      │
```

---

## Design decisions worth explaining

These are the choices an interviewer is most likely to probe.

### 1. The JWT lives in an httpOnly cookie, not localStorage

**Why:** JavaScript cannot read an httpOnly cookie, so an XSS vulnerability cannot steal the token. Open DevTools → Console and type `document.cookie` while logged in — the token is not there. With `localStorage`, any injected script does `localStorage.getItem('token')` and exfiltrates it instantly.

**The tradeoff, stated honestly:** cookies are sent automatically, which opens the door to CSRF. Mitigated by `SameSite=Lax`, a same-origin deployment, and the fact that every state-changing endpoint is a JSON `POST`/`PATCH`/`DELETE` — which a cross-site HTML form cannot forge.

**It is still JWT authentication.** The cookie is transport; the JWT is the credential. It is signed with HS256, verified on every request, and carries an `exp`.

**Known limitation:** a stateless JWT cannot be revoked server-side. A token copied before logout stays valid until it expires. Real revocation needs a denylist or short-lived access tokens with refresh rotation — deliberately out of scope here rather than half-built.

### 2. The cart stores no prices. The order stores nothing but prices.

Two deliberately opposite rules:

- **Cart** holds `{ product, qty }` only. Price is read live from the `products` collection on every read, so a price change is reflected in every open cart immediately.
- **Order** *snapshots* name, price and image at purchase time. It keeps `product` only as a link, never as the source of price truth.

**Why the order must snapshot:** if it populated the price live, raising a product from ₹99 to ₹129 would retroactively rewrite what the customer *paid*, and deleting a product would blank out old orders. An order is an immutable historical record of a transaction.

You can demonstrate this: place an order, change the product's price in Atlas, then reload your order history. The old price is still there.

### 3. Money is stored as integer cents

`priceCents: 12999`, never `129.99`. IEEE-754 binary floats cannot represent `0.1` exactly (`0.1 + 0.2 !== 0.3`), so summing line items accumulates error. Money is a discrete count of the smallest currency unit, which makes an integer the *correct* type rather than a workaround. All arithmetic happens server-side in cents; `formatPrice()` converts once, at render.

### 4. Checkout is a transaction with conditional atomic decrements

```js
Product.updateOne(
  { _id, countInStock: { $gte: qty } },   // ← the guard
  { $inc: { countInStock: -qty } },
  { session }
)
```

Two separate things make this correct:

- **The `$gte` filter** makes the check and the decrement one atomic operation. Reading stock, checking it in JS, then writing is a time-of-check/time-of-use race that two concurrent checkouts both pass — overselling the item.
- **The transaction** makes the whole set all-or-nothing. Without it, failing on item 3 of 4 leaves items 1–2 decremented with no order to account for them.

Atlas M0 is a replica set, so transactions are available. (A standalone local `mongod` is not — the code falls back to compensating writes there and logs a warning.)

### 5. Search uses an escaped regex, not a `$text` index

`$text` does whole-word stemmed matching, so typing "head" would match nothing until you finish "headphones" — a broken search box. A case-insensitive regex gives substring, as-you-type matching, which is the UX you actually want.

**The tradeoff, which you should volunteer before an interviewer finds it:** an unanchored case-insensitive regex **cannot use an index** and performs a collection scan. At 16 documents that is irrelevant. At 100k you would move to Atlas Search (Lucene-backed) or accept `$text`'s whole-word matching. Knowing *why* your index doesn't apply is the strong answer.

User input is always escaped before it reaches `RegExp` — unescaped, `.` would match everything and pathological input becomes a ReDoS vector.

### 6. Browse state lives in the URL

`/?q=head&category=Audio&page=2&sort=price_asc` — via `useSearchParams`, not `useState`. This gives a working back button, refresh-safe filters, and shareable links for free.

The first keystroke of a search **pushes** a history entry; subsequent keystrokes **replace**. So Back returns you to the unfiltered list, but typing one word doesn't stuff eight entries into the history stack.

### 7. Adding to cart requires logging in

Clicking "Add to cart" while logged out redirects to `/login` and returns you to the product.

**This is worse UX than a real store**, and that's a deliberate tradeoff. A guest cart is not a small feature — it's a second, parallel cart implementation in `localStorage` plus a merge algorithm that must answer: same product in both carts, sum or take the max? What if the sum exceeds stock? What if a guest-cart product was deleted? Every one of those is a branch, and merge-on-login is genuinely bug-prone. One correct cart beat two carts and a merge.

The migration path, if conversion mattered: keep the guest cart in `localStorage` and merge on login with an explicit conflict policy (sum, clamped to stock).

### 8. The server owns all money and all trust

- The client sends `{ productId, qty }` — **never a price**. If any route accepted a price from the request body, the whole store would be free.
- Every cart and order query is scoped to `req.user._id` at the data layer, not by hiding UI.
- Requesting another user's order returns **404, not 403** — a 403 would confirm the order exists, which is an information leak.
- Every cart endpoint returns one identical canonical shape, so the client never recomputes totals. It just does `setCart(res.cart)`.

### 9. Passwords

- **bcrypt at cost factor 12** (2^12 = 4096 rounds). The goal is to make offline cracking of a leaked dump expensive. 10 is the library default and is dated.
- `bcryptjs`, not `bcrypt` — the native module needs node-gyp and Visual Studio Build Tools on Windows when no prebuild matches your Node version.
- The hash happens in a `pre('save')` hook guarded by `isModified('password')`, so re-saving a user doesn't re-hash an existing hash.
- `select: false` on the field means it is excluded from every query by default — `/api/auth/me` physically cannot leak it.
- Login returns an identical error for "no such email" and "wrong password", so nobody can enumerate registered accounts.
- `/api/auth` is rate-limited to 20 requests per 15 minutes per IP.

> **Trap worth knowing:** `User.insertMany()` and `findByIdAndUpdate()` **bypass save middleware**, so the hash hook never fires and you'd write a plaintext password. The seed script uses `User.create()` for exactly this reason.

---

## API reference

Base URL `/api`. Errors are always `{ "error": { "message": string, "details"?: [...] } }`. Successes return the resource directly.

| Method | Path | Auth | Notes |
|---|---|:--:|---|
| `GET` | `/health` | – | `{ ok, db }` |
| `POST` | `/auth/register` | – | `{name,email,password}` → `201` + cookie · `409` if taken |
| `POST` | `/auth/login` | – | `{email,password}` → `200` + cookie · `401` generic |
| `POST` | `/auth/logout` | – | `204`, clears cookie |
| `GET` | `/auth/me` | ✅ | bootstraps client auth state on page load |
| `GET` | `/products` | – | `?q=&category=&page=1&limit=12&sort=` → `{items,page,pages,total}` |
| `GET` | `/products/:id` | – | `400` bad id · `404` missing |
| `GET` | `/products/meta/categories` | – | |
| `GET` | `/cart` | ✅ | creates an empty cart if none |
| `POST` | `/cart/items` | ✅ | `{productId, qty}` · `409` over stock |
| `PATCH` | `/cart/items/:productId` | ✅ | `{qty}` |
| `DELETE` | `/cart/items/:productId` | ✅ | |
| `DELETE` | `/cart` | ✅ | empties the cart |
| `POST` | `/orders` | ✅ | `{shippingAddress}` → `201` · `400` empty · `409` stock |
| `GET` | `/orders` | ✅ | current user only, newest first |
| `GET` | `/orders/:id` | ✅ | `404` if not yours |

`sort` is a whitelist: `newest` · `price_asc` · `price_desc` · `name_asc`. An unknown `category` returns `400` rather than being silently ignored — silently ignoring makes a typo'd filter return everything, which reads as a bug.

---

## Proving it works

Everything below is a real, repeatable demo.

> **PowerShell note:** `curl` is an alias for `Invoke-WebRequest`, whose `-d`/`-H` flags mean different things and will confuse you. Use **`curl.exe`** explicitly, or `Invoke-RestMethod`.

### Passwords are hashed, salted, and never leave the server

**The ten-second demo:** register **two users with the same password**. In Atlas → Browse Collections → `users`, the two `password` fields are **completely different strings**:

```
$2b$12$LQv3c1yqBWVHxkd0LHAkCO...
 │   │  └── 22-char salt, then the 31-char hash
 │   └───── cost factor 12 → 2^12 = 4096 rounds
 └───────── bcrypt algorithm identifier
```

Identical passwords producing different hashes is *visible proof of per-user salting* — that's what defeats rainbow tables. An attacker holding the dump can't precompute anything and must brute-force each password independently, 4096 rounds at a time.

Confirm the hash never leaves the server:

```powershell
$r = Invoke-RestMethod -Uri http://localhost:5050/api/auth/register -Method Post `
  -ContentType 'application/json' `
  -Body '{"name":"Ana","email":"ana@example.com","password":"Password123!"}' `
  -SessionVariable s
$r.user | Format-List     # name, email, _id — no password field
$s.Cookies.GetCookies("http://localhost:5050") | Select-Object Name,HttpOnly,Secure,Path
```

"Securely" is three separate things, and it's worth naming all three: **in transit** (`mongodb+srv://` uses TLS by default), **at rest** (Atlas encrypts storage by default), and **irreversibly** (bcrypt at cost 12 — not recoverable even with full database access). Caveat to volunteer first: locally there is no HTTPS, which is why `secure: true` on the cookie is gated on `NODE_ENV === 'production'`.

### The JWT

1. DevTools → Application → Cookies → `token` shows **HttpOnly ✓**, SameSite `Lax`.
2. **Console → type `document.cookie` → the token is not there.** That's the XSS demo.
3. Copy the value into [jwt.io](https://jwt.io): header `{"alg":"HS256"}`, payload `{sub, iat, exp}`. Point out what's **absent** — no email, no name. The token is a bearer of identity and nothing else.
4. **Tamper test:** edit one character of the cookie in DevTools → refresh → **401**. This proves you `verify()` the signature rather than just `decode()` the payload. (`jwt.decode` vs `jwt.verify` is a real interview question.)
5. **Expiry test:** set `JWT_EXPIRES=10s`, restart, log in, wait 15s, refresh → `401 "Session expired"`. Restore to `7d`.
6. **Authorization ≠ authentication:** log in as user A and request user B's order id → **404, not 403**.

### The cart really is server-persisted

Add items in Chrome, then log in as the same user in Edge or a private window — **the cart is there**. That is the difference between "add to cart" and "add to cart backed by a database", and it's the difference between a claim and a demonstration.

### Session persistence

Log in, then **hard-refresh (F5)** — you stay logged in. That proves the `/api/auth/me` bootstrap, not a `useState` that survives until reload.

### The order snapshot

Place an order → change that product's price in Atlas → reload `/orders`. **The order still shows the price you paid.**

### The stock guard

The catalogue seeds **Ridge 4K Webcam with `countInStock: 2`** and **Halo Sleep Ring with `countInStock: 0`** on purpose. Try to add 3 webcams, or add the sold-out ring — both return a real `409` with a real message. Check `countInStock` in Atlas before and after a successful checkout.

---

## Troubleshooting

| Symptom | Cause |
|---|---|
| ~30s hang, then `MongooseServerSelectionError` | Your IP isn't in the Atlas allowlist (**Network Access**). This is *not* a connection-string problem, though it reads like one. |
| Seed says "success" but Atlas looks empty | `MONGO_URI` has no database name — you wrote to a database called `test`. Add `/ecommerce` before the `?`. |
| `MONGO_URI` is `undefined` but it's clearly in `.env` | The file was saved as UTF-8 **with BOM**. Re-save as UTF-8 without BOM. |
| Bewildering connection-string parse error | An unescaped `@ : / ? #` in the password. Use Atlas's autogenerated password. |
| Works on a phone hotspot, not on your wifi | Campus/corporate/VPN networks often block outbound port 27017, or restrict the SRV DNS lookup. |
| `EADDRINUSE` / `EACCES` with nothing running | Hyper-V/WSL2 reserve port ranges on Windows. This project uses **5050**, not 5000, to dodge that. Check with `netstat -ano \| findstr :5050`. |
| `/api/auth/me` fires twice on load | React StrictMode double-invokes effects **in development only**. This is intentional and harmless — don't "fix" it. |
| Logout appears to do nothing | `clearCookie` must be passed the same `path`/`sameSite`/`secure` options the cookie was set with. That's why `cookieOptions()` is a single exported function. |

---

## Deploying

Deploy **single-origin**: Express serves the built React app and the API from one host. Cookies stay first-party, CORS never enters the picture, and it's less work than two services.

Splitting the client onto Vercel and the API onto Render makes them cross-*site*, which forces `SameSite=None; Secure` — a third-party cookie, subject to Safari ITP and Chrome's restrictions. Avoid it.

```bash
# 1. Build the client
cd client && npm run build          # → client/dist

# 2. Deploy the server (Render / Railway / Fly)
#    Root directory: server
#    Build command:  npm install
#    Start command:  npm start
```

The prod branch in `app.js` already serves `client/dist` and handles the SPA fallback (`/*splat` — note `app.get('*')` throws in Express 5).

Environment variables to set on the host:

| Var | Value |
|---|---|
| `NODE_ENV` | `production` — this is what flips the cookie to `Secure` |
| `MONGO_URI` | your Atlas string, including `/ecommerce` |
| `JWT_SECRET` | a **fresh** 64-char hex value, not your local one |
| `PORT` | usually injected by the host |

Also: add the host's outbound IP to the Atlas allowlist, and **never commit `.env`**. If you ever do, `git rm --cached` is not enough — it's in history forever, and you must rotate the Atlas password *and* regenerate `JWT_SECRET`.

---

## Honest scope

**Built and demoable:** product catalogue, search, category filter, sorting, pagination, product detail pages, registration and login, JWT auth via httpOnly cookie, protected routes, server-persisted cart with stock validation, transactional checkout with atomic stock decrements, price-snapshotted order history.

**Deliberately not built:** payments (the button says "Demo project — no payment is taken"), an admin panel, product reviews, order status transitions, email, password reset, refresh-token rotation, guest carts.

### Two notes on how this project is described

If you're putting this on a CV, two common phrasings don't survive scrutiny:

- **"Comprehensive e-commerce website"** — there are no payments, no admin, and no reviews, so "comprehensive" is a word you'd have to defend without gaining anything. Specific beats grand:
  > *Built a full-stack e-commerce web application (product catalogue with search/filter/pagination, JWT authentication, server-persisted cart, checkout, and order history) using the MERN stack.*

  Longer, entirely true, and every noun is something you can open in a browser.

- **"JWT authentication… ensuring user privacy"** — a JWT authenticates identity; it does not confer privacy. What's actually true is stronger:
  > *Implemented stateless JWT authentication via httpOnly cookies (XSS-resistant), scoping all cart and order access to the authenticated user.*

The substance is real. It's the adjectives that need work.

---

## Notes

Product images are **locally generated SVGs** (`server/public/images/`), served by Express. No external CDN, deliberately: a hotlinked image host means the catalogue breaks on flaky wifi, a third party can rate-limit you mid-demo, and helmet's CSP `img-src` would have to be widened — weakening the security story told in the same breath.

To use real photos instead: drop `.jpg` files into `server/public/images/`, update the `image` fields in `server/src/seed/products.js`, and re-run `npm run seed`.
