# Sales Challan App

Node/TypeScript/Express + React + Postgres. Login, customer CRM, product/stock, and sales challans that deduct stock on confirm.

## 1. Database
1. Create a free Postgres instance on [Supabase](https://supabase.com) or [Neon](https://neon.tech).
2. Copy the connection string.
3. Run `backend/schema.sql` against it (Supabase: SQL Editor → paste → Run. Neon: use their SQL console or `psql`).
4. Manually insert one admin user to log in with (password must be a bcrypt hash — easiest is to call `POST /api/auth/register` once the server is running, see below).

## 2. Backend
```
cd backend
cp .env.example .env   # fill in DATABASE_URL and JWT_SECRET
npm install
npm run dev             # http://localhost:4000
```
Create your first user:
```
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin","email":"admin@test.com","password":"password123","role":"admin"}'
```

## 3. Frontend
```
cd frontend
cp .env.example .env    # points at http://localhost:4000/api
npm install
npm run dev              # http://localhost:5173
```
Log in with the user you created above.

## How it works
- **Auth**: JWT with a `role` claim (admin/sales/warehouse/accounts). Frontend stores the token in localStorage and sends it as `Authorization: Bearer <token>`.
- **Customers / Products**: standard CRUD, same pattern on both backend and frontend.
- **Stock**: `products.current_stock` is the fast-read source of truth; every change is also logged to `stock_movements` for an audit trail.
- **Challans**: creating one snapshots product name/price into `challan_items` at creation time (so later price changes don't rewrite history). Confirming a challan is one DB transaction that checks stock for every line item first — if any line is short, the whole confirm is rejected with no partial deduction — then deducts stock and logs a movement for each line.

## Known gaps / cut for time
- No password reset, no email verification.
- Role checks are page-level on the frontend, not fully enforced per-endpoint on the backend — fine for this scope, call out as a known gap if asked.
- No PDF export, no file uploads, no Docker/CI.
- No automated tests.

## API summary (for Postman)
- `POST /api/auth/register`, `POST /api/auth/login`
- `GET/POST /api/customers`, `GET/PUT/DELETE /api/customers/:id`
- `GET/POST /api/products`, `PUT /api/products/:id`, `POST /api/products/:id/adjust-stock`
- `GET/POST /api/challans`, `GET /api/challans/:id`, `POST /api/challans/:id/confirm`

Import these into Postman manually (or hit them with curl) and export the collection — takes ~10 minutes once the routes are working.
