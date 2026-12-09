# Multistore

A platform for creating, managing and monitoring several online stores from one admin area.

| Folder      | What it is                                                   |
| ----------- | ------------------------------------------------------------ |
| `backend/`  | Express 5 REST API (TypeScript), Prisma 7 ORM, PostgreSQL    |
| `frontend/` | Next.js 16 App Router app: admin area and public storefronts |
| `shared/`   | Zod schemas, types and constants used by both apps           |

## Requirements

- Node.js 20.19 or newer (developed on Node 26)
- PostgreSQL 16 or newer, either installed locally or through Docker

## Setup

1. Install dependencies (this also generates the Prisma client):

   ```bash
   npm install
   ```

2. Start PostgreSQL. Pick one:

   - **Local install**: create an empty database, for example with pgAdmin or:
     ```bash
     psql -U postgres -c "CREATE DATABASE multistore;"
     ```
   - **Docker**: `docker compose up -d` starts PostgreSQL on port **5433**
     (user, password and database are all `multistore`).

3. Create the env files from the examples:

   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env.local
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"   # paste as JWT_SECRET
   ```

   In `backend/.env`, `DATABASE_URL` must be a full connection string:
   `postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=public`. If the password contains
   characters such as `@`, `:`, `/` or `#`, URL-encode them (for example `@` becomes `%40`).

   Optional, for AI design (see [AI design from a reference](#ai-design-from-a-reference)): add a
   free `GEMINI_API_KEY` to `backend/.env`, and install the browser used for website screenshots:

   ```bash
   npx -w backend playwright install chromium
   ```

4. Apply migrations and load the sample data:

   ```bash
   npm run db:deploy
   npm run db:seed
   ```

5. Start everything in watch mode (shared package, API and web app):

   ```bash
   npm run dev
   ```

   - Web app: http://localhost:3000 (sign in with the demo account below)
   - API: http://localhost:4000. http://localhost:4000/api/health should return
     `"database": "ok"`.

## Sample data

`npm run db:seed` creates a demo account. It is safe to run again; it replaces the demo data.

- Email: `demo@multistore.test`
- Password: `Demo12345`

It owns five stores: Northwind Outfitters (English), an Arabic store (RTL), an Algerian store
(Arabic, DZD, delivery per wilaya), Maison Lumiere
(French) and Atelier Berlin (German, inactive). Together they hold 29 products, some of them low
on stock, and about three months of orders.

Northwind Outfitters also has a shopper account, with two saved addresses and the store's orders
placed under that email. Sign in at http://northwind-outfitters.localhost:3000/account:

- Email: `sarah.johnson@example.com`
- Password: `Demo12345`

## Scripts (run from the repository root)

| Script               | What it does                                                      |
| -------------------- | ----------------------------------------------------------------- |
| `npm run dev`        | Builds `shared`, then runs `shared`, API and web app with reload  |
| `npm run build`      | Production build of all three packages                            |
| `npm start`          | Runs the production builds of the API and web app                 |
| `npm run typecheck`  | Type-checks everything                                            |
| `npm run db:migrate` | Creates and applies a new migration after editing `schema.prisma` |
| `npm run db:deploy`  | Applies existing migrations (CI and production)                   |
| `npm run db:seed`    | Loads the sample data                                             |
| `npm run db:reset`   | Drops the database, re-applies migrations and re-seeds            |
| `npm run db:studio`  | Opens Prisma Studio to browse the data                            |

## API conventions

- Every route is under `/api`.
- Success: `{ "data": ... }`. Lists add `{ "meta": { page, pageSize, total, totalPages } }`.
- Errors: `{ "error": { "code", "message", "fields"? } }`, where `fields` maps each invalid field
  to its messages.
- Request bodies are validated with the Zod schemas in `shared/`, which the frontend also uses.

## Authentication

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`.
- Passwords are hashed with bcrypt (12 rounds). Sign-in and sign-up are rate limited per IP.
- The session is a JWT in an httpOnly, SameSite=Lax cookie (`COOKIE_NAME`). The browser only
  talks to the Next.js origin, which proxies `/api` and `/uploads` to Express, so the cookie is
  first-party and no CORS setup is needed.
- `frontend/src/proxy.ts` sends visitors without a session cookie to `/login`. The admin layout
  then verifies the session with the API on every request.

## Styling

Tailwind CSS v4 is the main styling system. Bootstrap (through react-bootstrap) is used only
for modals, dropdowns, toasts and spinners. To keep them from conflicting:

- Only those Bootstrap components are compiled (`frontend/src/styles/bootstrap.scss`). Bootstrap's
  grid and utility classes are left out, so no class names collide with Tailwind.
- Tailwind's preflight is off; Bootstrap reboot is the base reset.
- Bootstrap sits in its own CSS cascade layer, ordered before Tailwind utilities, so a Tailwind
  class always overrides a Bootstrap style.

The brand color is purple (Tailwind `violet`): `#7C3AED`, `#4C1D95` for hover and dark areas,
`#EDE9FE` for light tints, on white with neutral grays. Use `violet-*` classes in the admin.
Storefronts take their colors from the store theme, whose default is the same purple.

Motion follows one set of rules (tokens in `app/globals.css`, helpers in `lib/motion.ts`):

- Every animation lasts `300ms` with `cubic-bezier(0.16, 1, 0.3, 1)` (fast start, smooth
  settle, no overshoot), and only animates `transform` and `opacity`.
- Cards, panels and list items enter from `opacity: 0; transform: translateY(8px)`. Add the
  `enter-up` class and `style={stagger(index)}` so each sibling starts 40ms after the previous
  (`animation-delay: calc(var(--i) * 40ms)`, capped after 12 items).
- Route changes fade and slide the content area with React's `<ViewTransition>`
  (`components/ui/PageTransition.tsx`); the header and sidebar stay still.
- The active item in the sidebar and in the store tabs is marked by an indicator that slides to
  the new item (`components/ui/ActiveIndicator.tsx`).
- Everything sits behind `prefers-reduced-motion: no-preference`; with reduced motion, views
  and indicators change instantly. Browsers without the View Transitions API skip only the route
  animation.

## Database

Tables: `users`, `stores`, `shipping_methods`, `categories`, `products`, `product_images`,
`orders`, `order_items`, `customers`, `customer_addresses`. Deleting a user deletes their stores,
and deleting a store deletes its shipping methods, categories, products, orders and customers.
Deleting a customer deletes their addresses and keeps their orders (the order's `customer_id`
becomes empty). Order items keep a copy of the product name, SKU and price, so deleting or editing a
product does not change past orders.

A store's language is a plain string checked against `shared/src/constants/languages.ts`.
Adding a language needs no migration.

Each store also keeps two JSON documents, both validated with Zod before they are saved:

- `theme`: colors, fonts, corner radius, spacing, header, product card and footer styles, and the
  ordered list of home page sections (`shared/src/schemas/theme.ts`).
- `settings`: public contact details, payment options and the footer pages
  (`shared/src/schemas/store-settings.ts`).

A stored value that is missing or invalid is read as the default, so a storefront never breaks
on bad data.

## Store builder

"Create store" asks only for a name and a language. In one transaction the API creates the store
with everything a working shop needs (`shared/src/store-defaults.ts`):

- an address: a slug that doubles as the subdomain, made from the name. Names with no Latin
  letters get `store-<code>`; taken and reserved names (`www`, `api`, `admin` and others) get a
  short code added.
- a currency: USD for English and EUR for French, Spanish and German. Arabic stores choose one
  of 13 Arab currencies (SAR by default, also AED, KWD, QAR, BHD, OMR, JOD, IQD, EGP, LYD, TND,
  DZD and MAD). The list and each currency's starting shipping prices are in
  `shared/src/constants/currencies.ts`; the owner can change the currency later.
- the purple and white theme.
- footer pages (About, Terms, Privacy, Shipping and returns) written in the store language.
- standard and express shipping methods, named in the store language and priced in its currency.
- cash on delivery turned on.

## AI design from a reference

Owners can show the AI a design they like and get a storefront theme that matches it, either in
"Create store" (optional) or at any time from a store's **Design** tab.

- **Sources**: an uploaded PNG, JPEG or WebP image (up to 8 MB), a website address (the server
  takes a screenshot with Playwright) or a Figma link (rendered through the Figma API with
  `FIGMA_ACCESS_TOKEN`). Sources the server is not set up for are shown as unavailable.
- **AI**: Gemini through the official `@google/genai` SDK, model `GEMINI_MODEL`
  (`gemini-3.8-flash` by default, on the free tier). When it is busy, the request is tried once
  on `GEMINI_FALLBACK_MODEL` (`gemini-3.5-flash-lite`). The provider is picked with
  `AI_PROVIDER` behind the `DesignAIProvider` interface
  (`backend/src/modules/design/providers/`), so a Claude provider can be added later.
- **Output**: the AI answers in a fixed JSON schema (`AI_DESIGN_JSON_SCHEMA` in
  `shared/src/schemas/design.ts`): palette, fonts, corner radius, spacing, header, product cards,
  footer and the order and type of home page sections. The answer is validated with Zod and
  applied on top of the store's current theme by `applyAiDesign()`, which also corrects colors
  that would make text hard to read. No code is generated: the storefront is always built from
  the same section components.
- **Store content stays the store's own**: name, logo, texts, images and products never come
  from the reference. The AI is told to ignore any text in the picture.
- **Privacy**: only the picture is sent. Uploaded images have their metadata (EXIF, GPS, XMP,
  text chunks) removed first; no store, owner or customer data is included.
- **Draft, preview, publish**: the result is saved as the store's draft (`theme_draft`). The
  Design tab shows it in a live preview (desktop or phone), lets the owner adjust colors, fonts,
  shapes and the section order, regenerate, discard or publish. Customers keep seeing the
  published theme until then. The preview uses a 30-minute token, kept in an http-only cookie
  limited to that store's `/store/<slug>` pages.
- **Failures never block anything**: the store is created first with the default template. When
  the AI is busy (429 or 5xx) the owner sees "AI design is busy, try again in a minute" with
  Try again or Keep the current design. Without `GEMINI_API_KEY` the feature is shown as not set
  up and everything else works.
- **Website safety**: addresses that resolve to local, private, link-local or reserved networks
  are refused, also for redirects and every request the page makes, and the browser is pinned to
  the checked IP address. Only ports 80, 443, 8080 and 8443 are allowed. Sites that block
  automated visits (bot checks, 401, 403 or 429) get a clear message asking for an uploaded
  screenshot instead.
- **Limits**: 10 generations per owner every 10 minutes in production, and at most 2 website
  screenshots at the same time.

API (owner only, under `/api/stores/:storeId/design`): `GET /` (theme, draft, preview token and
what is available), `POST /generate` (multipart: `source=image` with `image`, or `source=url|figma`
with `url`), `PUT /draft`, `POST /draft/publish` and `DELETE /draft`. `GET
/api/stores/design-capabilities` tells the Create store form what is available.

### Storefront addresses

Every store answers on `<subdomain>.<STOREFRONT_ROOT_DOMAIN>`, with
`<STOREFRONT_ROOT_DOMAIN>/store/<slug>` as a fallback. In development that is
`http://<subdomain>.localhost:3000`; browsers resolve `*.localhost` on their own, so no hosts
file is needed. Set `STOREFRONT_ROOT_DOMAIN` and `STOREFRONT_PROTOCOL` in `frontend/.env.local`.

### Storefront

Each store's shop lives in `frontend/src/app/(storefront)/store/[slug]/`. `proxy.ts` rewrites
subdomain requests to these routes, so one set of pages serves both addresses.

| Page               | What it shows                                                  |
| ------------------ | -------------------------------------------------------------- |
| `/`                | Home: the theme's sections (hero, categories, featured, ...)   |
| `/products`        | Catalog with search, category, sort, in-stock filter and pages |
| `/products/<slug>` | Product detail with gallery, stock, add to cart and related    |
| `/cart`            | Cart, priced by the API                                        |
| `/checkout`        | Contact, address, shipping method and payment                  |
| `/orders/<token>`  | Order confirmation (private link)                              |
| `/contact`         | Contact details from the store settings                        |
| `/pages/<page>`    | `about`, `terms`, `privacy` and `shipping-returns`             |
| `/account`         | Order history (signed-in customers)                            |
| `/account/...`     | `addresses`, `profile`, `login` and `register`                 |

- Every color, font, corner radius and spacing comes from the store theme, applied as CSS
  variables (`--sf-*`, see `components/storefront/theme-style.ts`). Text comes from the store's
  locale file; Arabic stores render right to left.
- The cart is kept in the browser (`localStorage`, one per store). Prices, stock and totals
  always come from the API (`POST /api/storefront/<slug>/cart/quote`), never from the browser.
- Placing an order (`POST /api/storefront/<slug>/orders`) re-prices the cart and reserves stock
  in one transaction. When stock ran out in the meantime it answers `409 CART_CHANGED` and the
  checkout asks the shopper to review the cart. Order placement is rate limited per IP.
- Every product page has two buttons: "Order now" and "Add to cart". In most stores "Order now"
  adds the product and goes straight to checkout.
- Cash on delivery works now; card payments come with Stripe in a later stage.

#### Algerian stores (DZD)

Stores that sell in Algerian dinars deliver per wilaya instead of using shipping methods:

- "Order now" opens a form on the product page: first name, last name, phone, wilaya, and home
  delivery or pickup at the delivery office. The order is placed from there, with no cart.
- The cart checkout asks for the same details.
- Each of the 58 wilayas has a home price and an office price. Defaults by zone (Algiers, north,
  highlands, south, far south) are in `shared/src/constants/algeria.ts`; a store can override
  them per wilaya in `settings.wilayaDelivery` (null turns a delivery type off). The editor for
  these prices comes with the settings stage.
- Phone numbers must be Algerian (`05`, `06`, `07` mobiles or landlines, with or without
  `+213`). These orders have no email address.

Orders are sent as `mode: "standard"` (shipping method and full address) or `mode: "wilaya"`
(`delivery: { wilaya, type: "HOME" | "OFFICE" }`); the API rejects the mode that does not match
the store's currency.

- An inactive store shows a "closed" page instead of its shop.

#### Customer accounts

Shoppers can create an account in a store, or keep checking out as guests.

- **One account per store.** Accounts belong to a store (`customers`, unique per store and
  email), so the same email can sign up in several stores with different passwords, and an
  account never sees anything from another store.
- **Session**: a JWT in an httpOnly, SameSite=Lax cookie named `ms_customer_<storeId>`, valid for
  `CUSTOMER_SESSION_EXPIRES_IN` (30 days by default). The token names its store and has its own
  audience, so it is refused by the admin API and by every other store. The cookie has no Domain
  attribute: on a store's subdomain no other store can receive it. Server pages forward only this
  one cookie to the API, never the admin session.
- **Pages**: sign in and create an account (`/account/login`, `/account/register`, with a
  `?next=` path inside the store), order history with status and a link to each order, saved
  addresses (add, edit, delete, choose the default; up to 20) and profile (name, phone and
  password). The header has an account icon. Account pages are only for signed-in customers;
  guests are sent to the sign-in page.
- **Checkout**: signed-in customers see their name, email, phone and default address already
  filled in, can pick another saved address, and can save a new one to their account. Orders
  placed while signed in appear in the order history. Guest orders are never attached to an
  account afterwards, even with the same email, because the email is not verified.
- **Algerian stores** save wilaya addresses (name, Algerian phone and wilaya) instead of street
  addresses, and prefill the wilaya checkout from them.
- Passwords use the same rules and hashing as the admin (bcrypt, at least 8 characters with a
  letter and a number). Sign-in, sign-up and password changes are rate limited per IP, counted
  apart from the admin sign-in. Password reset by email comes later, with email sending.

Account API, under `/api/storefront/<slug>/account/`: `POST register`, `POST login`,
`POST logout`, `GET me`, `PATCH me`, `PUT password`, `GET orders?page=`, `GET addresses`,
`POST addresses`, `PUT addresses/<id>`, `POST addresses/<id>/default` and
`DELETE addresses/<id>`. Placing an order while signed in links it to the account; send
`saveAddress: true` to keep its address.

Public API (no sign-in): `GET /api/storefront/stores/<slug or subdomain>?by=slug|subdomain`,
then under `/api/storefront/<slug>/`: `categories`, `products`, `products/<slug>`,
`pages/<key>`, `cart/quote`, `orders` and `orders/<token>`.

### Translations

Storefront text lives in `shared/src/locales/<code>.json`. `en.json` is the reference: every
other file is type-checked against it, so `npm run typecheck` fails when a key is missing.
Plural strings are objects keyed by `Intl.PluralRules` categories (`one`, `other`, and for
Arabic also `zero`, `two`, `few` and `many`).

To add a language:

1. Add it to `SUPPORTED_LANGUAGES` in `shared/src/constants/languages.ts`, with its text
   direction and the currencies it offers (the first is the default).
2. Copy `en.json` to `<code>.json` and translate it.
3. Register the file in `shared/src/locales/index.ts`.

## File uploads

Uploads go through the `StorageProvider` interface in `backend/src/storage/`. In development,
`LocalStorageProvider` writes to `backend/uploads/` and the API serves those files at `/uploads`.
`s3.storage.ts` describes how to add S3. Callers do not need to change.
