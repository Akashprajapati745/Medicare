# MEDICARE — MERN edition

Same application and business logic as the original Express + EJS project, now with a
**React** frontend (Vite) and a JSON API. `.env`, `utils/`, `models/`, `schema.js`,
`init/` (and the CSV) are unchanged.

## Run it

```bash
npm run install:all     # installs server + client dependencies
npm run seed            # (once) imports init/updated_indian_medicine_data.csv  [unchanged initDB.js]
npm run dev             # Express on :8080  +  React dev server on :5173
```

Open **http://localhost:5173/medicare** while developing (Vite proxies `/api` to Express, so the
existing session cookie just works — no CORS, no secrets in the browser).

Production: `npm run build && npm start` → Express serves the built React app and the API on :8080.

> `init/initDB.js` still connects to `mongodb://127.0.0.1:27017/medicare` exactly as before.
> To seed Atlas, run it with that URL edited (your original behaviour) — it was left untouched on purpose.

## Structure

```
app.js  middleware.js  schema.js      session / passport / Mongo store unchanged
controllers/  routes/                 same logic; now respond with JSON instead of res.render/redirect
models/  utils/  init/                UNCHANGED
client/src/{pages,components,services,hooks,context,utils,styles}
legacy-ejs/                           the original EJS views/controllers/app.js, kept for reference
tests/api-flow.mjs                    65-check end-to-end API test
```

URLs are identical to the old app (`/medicare/...` pages, now React routes). The API lives under
`/api/...` (e.g. `/medicare/medicines/search` page → `GET /api/medicines/search`).

## What changed, and why (minimum necessary)

| Area | Change |
|---|---|
| `res.render` / `req.flash` + `res.redirect` | → JSON `{ message, redirect }`; React shows toasts and navigates |
| `res.locals` (isUserLoggedIn…) | → `GET /api/auth/me` (never returns hash/salt) |
| Passport `failureRedirect` | → JSON 401 with passport's message (same strategies) |
| Shop/admin JSON | `hash`/`salt` excluded (EJS never exposed them; JSON would) |
| Error handler | JSON; unexpected errors are logged, never shown to the user |
| Packages | removed `ejs`, `ejs-mate`, `connect-flash` (no longer used) |

Small fixes found while porting: shop registration date in the admin list (the view read a
non-existent `createdAt`; the model field is `createAt`), the "shop rejected" banner (it was only
wired to a page that never showed it), the `store.on("error")` handler referenced an undefined `err`,
and the Original/Alternatives switch disappeared after clicking Alternatives.
