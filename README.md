# Constructor

A responsive quick-commerce storefront for construction materials and hardware.

## Run locally  

```bash
npm install
npm run dev
```

The app includes responsive navigation, contractor/B2B pricing, category browsing, searchable product cards, bulk pricing, material quantity calculator, cart interactions, testimonials, newsletter signup, and footer app links.

## Purchase flow

Database-backed category listings link to `/buy-now`; the cart links to `/checkout`.
The Buy Now page displays product data from `GET /api/products` and collects a
delivery pincode. Checkout and order confirmation are fail-closed: this API
currently has no customer address/authentication, delivery-rate, payment, or
customer order-creation endpoints, so checkout does not place an order or claim
payment success. `/order-success` only displays a confirmation when it receives
a backend-confirmed order in navigation state.

## MySQL API

The Express API uses the existing `construction_marketplace` MySQL database; it
does not create tables, insert seed rows, or alter existing data. Copy
`.env.example` to `.env` and set `DB_HOST`, `DB_PORT`, `DB_USER`,
`DB_PASSWORD`, and `DB_NAME`. Configure `AUTH_TOKEN_SECRET` with at least 32
random bytes and keep `.env` private. For a deployed frontend on a different
origin, set `FRONTEND_ORIGIN` to that exact HTTPS origin.

Start the API with:

```bash
npm start
```

Start the frontend separately with `npm run dev`. Vite proxies `/api` requests
to the local Express server. The API checks that the required existing tables
are present at startup and exits if the schema is incompatible.

Public endpoints:

- `GET http://127.0.0.1:3001/api/health`
- `GET http://127.0.0.1:3001/api/categories`
- `GET http://127.0.0.1:3001/api/products`

Seller endpoints are protected by a server-verified seller role and an
HTTP-only session cookie:

- `POST /api/auth/login` and `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET` / `PATCH /api/seller/profile`
- `GET` / `POST /api/seller/products`
- `PATCH` / `DELETE /api/seller/products/:id`
- `GET /api/seller/inventory`
- `PATCH /api/seller/inventory/:productId`
- `GET /api/seller/orders`
- `GET /api/seller/analytics`

Login requires an existing approved seller account whose password is stored as
a bcrypt hash. This database currently has no user or seller rows, so no seller
can log in until an account is provisioned through a trusted process. Do not
create demo users or authorize from browser-stored roles.

### Temporary local Seller Panel development mode

To preview the Seller Panel without a seller account, opt in from the same
PowerShell session that starts Vite:

```powershell
$env:VITE_SELLER_DEV_MODE = 'true'
npm run dev
```

Open `http://localhost:5173/seller/dashboard`. This mode is enabled only in the
Vite development build on `localhost` or a loopback address. It uses clearly
labelled in-memory development fixtures, sends no Seller Panel API requests,
and does not save form changes. Express authentication and protected seller
routes remain unchanged.

To restore normal Seller Authentication, stop Vite, clear the temporary
session variable, and restart Vite:

```powershell
Remove-Item Env:VITE_SELLER_DEV_MODE -ErrorAction SilentlyContinue
npm run dev
```

Production builds cannot enable this mode.

The existing schema has no product brand, subcategory, or draft-status fields.
The seller form identifies brand and subcategory as unavailable; product
creation uses the existing pending/approved/rejected/inactive statuses and does
not let sellers approve their own products. Product images are stored as URLs
in the existing `product_images` table. Product removal is a soft deactivation
so order history and foreign-key references remain intact.
