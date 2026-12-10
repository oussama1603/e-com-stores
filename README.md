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

## Scripts (run from the repository root)

| Script               | What it does                                                      |
| -------------------- | ----------------------------------------------------------------- |
| `npm run dev`        | Builds `shared`, then runs `shared`, API and web app with reload  |
| `npm run build`      | Production build of all three packages                            |
| `npm start`          | Runs the production builds of the API and web app                 |
| `npm run typecheck`  | Type-checks everything                                            |
| `npm run lint`       | ESLint on all packages; fails on any warning                      |
| `npm test`           | Builds `shared`, then runs the Vitest tests                       |
| `npm run format`     | Formats the repository with Prettier                              |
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
- `/` is the public platform home page (`frontend/src/app/page.tsx`): what Multistore is, how
  it works, the features, and Log in / Register buttons. Signed-in visitors see "Go to
  dashboard" instead.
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
- Nothing shifts sideways: `html` always shows the scrollbar track, and table boxes scroll
  only sideways (`overflow-x-auto overflow-y-hidden`), so rows sliding in never add a scrollbar.
- Pages have no loading placeholders (no `loading.tsx`): when a link is clicked, the current
  page stays on screen until the next one is ready, then it changes.
- Route changes fade and slide the content area with React's `<ViewTransition>`
  (`components/ui/PageTransition.tsx`); the header and sidebar stay still.
- The active item in the sidebar and in the store tabs is marked by an indicator that slides to
  the new item (`components/ui/ActiveIndicator.tsx`).
- Everything sits behind `prefers-reduced-motion: no-preference`; with reduced motion, views
  and indicators change instantly. Browsers without the View Transitions API skip only the route
  animation.

Storefronts and the home page add a few more expressive effects on top (all in
`app/globals.css`, all off with reduced motion):

- Storefront page changes use `<PageTransition kind="store">`: the old page lifts away and the
  new one rises in with a light blur clearing.
- `.reveal` makes a section rise in as it scrolls into view (CSS scroll-driven animations;
  browsers without them just show the content). `.float-y`, `.drift`, `.pop-in`, `.soft-pulse`
  and `.fade-swap` are the decorative helpers used by the hero, cart badge, stock dot and gallery.
- The home page intro (`components/landing/OrderJourney.tsx`) is an animated scene built with
  HTML and CSS, not a video file: an order is placed, the owner is told (with a Google Sheet
  row), it is packed, shipped and delivered. It loops every 16 seconds without stopping and has
  no controls. Only visitors whose device asks for reduced motion see a still frame of the
  packed box instead. It has no frame: it sits straight on the hero background, its edges fade
  out through a CSS mask, and on small screens it shows below the text.

## Database

Tables: `users`, `stores`, `shipping_methods`, `categories`, `products`, `product_images`,
`orders`, `order_items`. Deleting a user deletes their stores, and deleting a store deletes its
shipping methods, categories, products and orders. Order items keep a copy of the product name, SKU and price, so deleting or editing a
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
- a currency: USD for English and EUR for French, Spanish, German and Lithuanian. Portuguese
  stores choose EUR (default) or BRL (Brazilian real). Arabic stores choose one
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
  footer and the order and type of home page sections. The header can be light, the brand color
  or dark, and the hero can sit on the brand color or on a light background with a large product
  photo. Colors are read from the interface (bar, background, buttons, text), not from photos or
  seasonal campaigns. The theme also covers pill or rounded buttons, title weight, centered or
  left section titles and a slim one-row header.
- **Measured styles** (websites only): besides the screenshot, the server reads the page's real
  colors, fonts, title weight, header bar color and height and button shapes
  (`backend/src/modules/design/style-hints.ts`) and gives them to the AI as exact values. Only
  colors, numbers and cleaned font names are passed, never page text. The answer is validated with Zod and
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
- **Slow sites**: the capture waits up to 20 seconds for the site to answer and 25 more for the
  page, then takes the screenshot with whatever has loaded.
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

**Custom domains.** In **Settings → Custom domain** an owner connects a domain they own
(`shop.yourbrand.com`). The card shows the DNS record to add: a `CNAME` from the domain to
`<subdomain>.<STOREFRONT_ROOT_DOMAIN>` (for a bare domain, an `ALIAS`/`ANAME` record). When a
request arrives on a host that is not the platform's, `frontend/src/proxy.ts` asks
`GET /api/storefront/domains/:host` which store uses it (remembered for a minute) and serves that
store; unknown hosts get the platform. A domain can be connected to one store only, and
addresses on the platform domain are refused. Card payments return the shopper to the domain
they paid from. To try one locally, send the host header:
`curl -H "Host: shop.example.test:3000" http://localhost:3000/` after connecting
`shop.example.test`, or add the name to your hosts file.

**Search engines.** Every store has `/robots.txt` (cart, checkout and order pages excluded) and
`/sitemap.xml` (home, catalogue, categories, every active product, contact and footer pages).
Pages give a canonical address and share previews (`og:` tags, the product's first photo) on
the store's preferred address: its custom domain if connected, otherwise its subdomain. The
platform's own `robots.txt` keeps the admin pages out.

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

- The default design (stores without a design reference) uses Poppins headings, large corners,
  raised product cards, a solid promo banner and feature cards. Its hero shows the store's first
  products as floating cards; products without photos get a soft gradient with their initial.
- The product page has a crossfading gallery (at most 448 px wide, no zoom on hover), arrows and keyboard support,
  a sticky gallery on wide screens, a stock badge, trust notes, and on phones an "Order now"
  bar that slides up once the main buttons scroll away.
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
- Payment is cash on delivery and/or card (Stripe), chosen per store. See "Shipping and
  payments" below.

#### Algerian stores (DZD)

Stores that sell in Algerian dinars deliver per wilaya instead of using shipping methods:

- "Order now" opens a form on the product page: first name, last name, phone, wilaya, and home
  delivery or pickup at the delivery office. The order is placed from there, with no cart.
- The cart checkout asks for the same details.
- Each of the 58 wilayas has a home delivery price and a stop desk (office pickup) price. The
  shopper pays the price of the wilaya and delivery type they choose.
- **Standard prices.** Without a price file, a store starts with: north (Algiers, the coast and
  the highlands) 500 DA stop desk and 900 DA home delivery; south (the Sahara wilayas) 900 DA
  stop desk and 1,300 DA home delivery. Home delivery is the stop desk price plus 400 DA
  (`STANDARD_OFFICE_PRICE` and `HOME_DELIVERY_EXTRA` in `shared/src/constants/algeria.ts`).
  "Use standard prices" in "Shipping & payments" fills them in again.
- **Delivery price file (optional).** The owner can upload the price list of their delivery
  company when creating the store, or later in the store's "Shipping & payments" tab, where
  single prices can also be edited.
  - Formats: Excel `.xlsx` or `.csv` (separated by `;`, `,` or tab). Old `.xls` files must be
    saved as `.xlsx` first. "Download template" gives a ready CSV with all 58 wilayas.
  - One row per wilaya. The wilaya can be its number (`16`, `16 - Alger`) or its name in French
    or Arabic. Columns are found from their titles (`Domicile`, `Home`, `منزل` / `Stop desk`,
    `Bureau`, `Office`, `مكتب`); without titles, the first price is home and the second is stop
    desk. Prices may be written `1400`, `1 400`, `1.400` or `1400 DA`.
  - An empty cell, `-` or `x` means that delivery type is not offered there. Wilayas missing from
    the file get no delivery, and the checkout does not let shoppers pick them.
  - The file is read in the browser (`shared/src/constants/wilaya-price-file.ts`) and the owner
    sees a summary and any problems before anything is saved. Only the prices are sent.
- Phone numbers must be Algerian (`05`, `06`, `07` mobiles or landlines, with or without
  `+213`). These orders have no email address.

Checkout never asks for an email. Standard stores ask for **full name, phone, address, city and
postal code** (all required), in a single "Shipping address" section; Algerian stores ask for first and last name, phone, wilaya and
delivery type. Shoppers are told the store will call them to confirm. Card payers can still
give an email on the Stripe page itself. Orders placed before this change may still show an
email, a second address line, a region or a country.

Orders are sent as `mode: "standard"` (shipping method and address) or `mode: "wilaya"`
(`delivery: { wilaya, type: "HOME" | "OFFICE" }`); the API rejects the mode that does not match
the store's currency.

- An inactive store shows a "closed" page instead of its shop.

Public API (no sign-in): `GET /api/storefront/stores/<slug or subdomain>?by=slug|subdomain`,
then under `/api/storefront/<slug>/`: `categories`, `products`, `products/<slug>`,
`pages/<key>`, `cart/quote`, `orders`, `orders/<token>` and `orders/<token>/pay`.

### Shipping and payments

Each store has a "Shipping & payments" tab in the admin:

- **Payment methods**: cash on delivery and card payments (Stripe). At least one must stay on.
  Card is only offered when the API has a Stripe key.
- **Shipping methods** (every currency except DZD): name, description, price (0 shows as
  Free), optional delivery estimate in days, on/off, order shown at checkout.
- **Delivery prices by wilaya** (DZD stores): home and stop desk price for each of the 58
  wilayas. Upload a new price file, download the current prices as a file, or edit a price.

Admin API, under `/api/stores/<storeId>/`: `GET|POST shipping-methods`,
`PUT shipping-methods/order`, `PUT|DELETE shipping-methods/<id>`, `PUT payment-settings` and
`PUT wilaya-delivery`. `GET /api/stores/payment-capabilities` says whether Stripe is set up.

#### Card payments with Stripe (test mode)

Only Stripe **test** keys are accepted (`sk_test_...` or `rk_test_...`); the API refuses to
start with a live key.

1. Create a free Stripe account and copy the test secret key from
   https://dashboard.stripe.com/test/apikeys into `backend/.env` as `STRIPE_SECRET_KEY`.
2. Restart the API, then turn on "Card payments" in a store's Shipping & payments tab.
3. To receive payment results right away, install the Stripe CLI and run:

   ```
   stripe listen --forward-to localhost:4000/api/payments/stripe/webhook
   ```

   Put the `whsec_...` secret it prints into `backend/.env` as `STRIPE_WEBHOOK_SECRET` and
   restart the API.

4. Check out with card `4242 4242 4242 4242`, any future date and any CVC.

How it works:

- A card order is created as `PENDING` with its stock reserved, then the shopper is sent to a
  Stripe Checkout page (in the store's language when Stripe has it). The page stays open for 30
  minutes; the order page has a "Pay now" button to go back to it.
- The order becomes `PAID` when Stripe confirms the payment, through the webhook. Without the
  webhook, the order page asks Stripe when it is opened, and the API checks open payments every
  5 minutes, so it also works without `stripe listen`.
- When the page expires unpaid, the order is cancelled and its stock is put back.
- Stripe sends shoppers back to the address they ordered from (subdomain or `/store/<slug>`),
  built from `STOREFRONT_ROOT_DOMAIN` and `STOREFRONT_PROTOCOL` in `backend/.env`.
- Some currencies are not supported by Stripe (or not for every account). In that case placing
  a card order shows "Card payment is not available right now" and nothing is reserved; use cash
  on delivery for those stores.

### Product SKU

Every product can have a SKU (stock keeping unit), in every store. It is optional: leave it
empty if you do not use product codes. When set, it must be unique within the store and may
contain letters, numbers, dashes and underscores (saved in capitals). Orders keep a copy of the
SKU, the product list can be searched by it, and it is shown on the product page and in the
Google Sheet.

### Orders in Google Sheets (optional)

A store can copy its orders to a Google Sheet the owner owns. The owner chooses this when
creating the store ("Orders in Google Sheets") or later in the store's Settings tab.

How it works:

- The owner creates a Google Sheet, shares it with the platform's service account email (shown
  on the form) as an **Editor**, and pastes its link. The link is checked right away; on
  success an orders tab ("Orders", in the store language) is added with a title row.
- Each order becomes one row: order number, date, customer, phone, email, wilaya or city,
  address, delivery, products, SKU, quantity, subtotal, shipping, total, currency and payment.
  Values are written as is (`RAW`), so phone numbers keep their leading 0.
- Cash on delivery orders are sent when they are placed, card orders once paid. Only orders
  placed after the sheet was connected are sent. Later status changes are not synced.
- If Google is unreachable or the sheet is no longer shared, the order stays queued, the
  Settings tab shows the problem, and the API retries every 2 minutes.

Setup (once, for the whole platform):

1. In the Google Cloud console, create a project, enable the **Google Sheets API**, and create
   a **service account**. Under the service account, go to Keys > Add key > JSON.
2. Save the downloaded file in `backend/`, for example as `backend/google-service-account.json`
   (files named `*service-account*.json` are ignored by git; never commit it).
3. In `backend/.env` set `GOOGLE_SERVICE_ACCOUNT_KEY_FILE=google-service-account.json` and,
   for dates in local time, `ORDER_SHEET_TIMEZONE=Africa/Algiers`. Restart the API.

Admin API: `GET /api/stores/sheet-capabilities`, `PUT /api/stores/<storeId>/order-sheet`
(`{ url }`) and `DELETE /api/stores/<storeId>/order-sheet`; `POST /api/stores` accepts an
optional `orderSheetUrl`.

### Visitor analytics

The dashboard and each store's overview show who visits the shops:

- **Right now** (live, refreshed every 10 seconds): visitors with a shop page open, pages
  opened in each of the last 30 minutes, and what they are looking at. Shops send a ping every
  20 seconds while a page is visible; a visitor is online while seen in the last minute.
- **Visitors over time** for the chosen period, with page views, pages per visitor and the
  change from the period before.
- **Top pages** (product pages by product name), **where visitors come from** (Google,
  Facebook, Instagram, TikTok, YouTube, X, WhatsApp, Snapchat, Bing, other sites by name, or
  direct), **devices** (phone, tablet, computer) and, on the main dashboard, **visitors by
  store**. The source is read from `utm_source`, ad click ids (`fbclid`, `gclid`, `ttclid`...)
  or the referring site, and kept for the whole visit.

Privacy: no cookies and nothing stored on the visitor's device besides where the visit came
from (for that tab only). A visitor id is a hash of the IP address, browser and store with a
random secret of the day; the secret is deleted the next day, so ids cannot be traced back and a
visitor counts once per day. Bots, link previews and the signed-in owner browsing their own shop
are not counted, and the draft preview sends nothing. Visits older than about 13 months are
deleted.

- Data: `page_views` (store, daily visitor id, path, source, device, time), `visitor_salts`
  (today's secret). Who is online is kept in the API's memory (it refills within seconds after
  a restart; with several API servers, each counts only its own visitors).
- API: `POST /api/storefront/:slug/visits` (`{ kind: "view" | "ping", path, referrer?, search? }`,
  60 a minute per IP in production); `GET /api/stores/visitors?range=` and
  `GET /api/stores/visitors/live` for all stores; the same under `/api/stores/:storeId/`.
- Code: `frontend/src/components/storefront/VisitTracker.tsx`,
  `frontend/src/components/dashboard/VisitorsSection.tsx`, `LiveVisitors.tsx`,
  `backend/src/modules/visits/`, `shared/src/utils/visits.ts`.

The **Orders** and **Customers** tabs of a store (`/stores/<id>/orders`, `/stores/<id>/customers`).

- **Order list:** status tabs with counts, search by order number (`#12` or `12`), customer
  name, email, phone or SKU, a payment method filter (when card payments are on), sorting and
  pages.
- **Order page:** items, totals, payment, customer, delivery address, Google Sheet state and
  buttons for the next status. A printable **invoice** opens at
  `/stores/<id>/orders/<orderId>/invoice` (outside the admin layout; "Print or save as PDF"
  uses the browser's dialog, `?print=1` opens it straight away).
- **Status rules** (`nextOrderStatuses` in `shared/src/schemas/order.ts`, enforced by the API):

  | From      | Cash on delivery           | Card                             |
  | --------- | -------------------------- | -------------------------------- |
  | Pending   | Paid, Shipped or Cancelled | Cancelled (Stripe marks it Paid) |
  | Paid      | Shipped or Cancelled       | Shipped or Cancelled             |
  | Shipped   | Delivered or Cancelled     | Delivered or Cancelled           |
  | Delivered | final                      | final                            |
  | Cancelled | final                      | final                            |

  Cancelling puts every item back in stock and closes an open Stripe payment page. It does not
  refund a card payment: the owner refunds it in the Stripe dashboard (the dialog says so). The
  status change is conditional on the status that was read, so two people changing the same
  order at once get a "changed in the meantime" error instead of a double restock.

- **Customers:** shoppers have no accounts, so customers are built from order contact
  details. New orders have no email, so customers are grouped by phone digits; older orders
  with an email are grouped by that email (ignoring case). The list shows orders, total spent (cancelled orders
  not counted) and last order; a customer's page adds average order, first order, delivery
  addresses and their orders. The customer id in the URL is the email or phone, base64url
  encoded.
- API: `GET /api/stores/:storeId/orders`, `GET .../orders/:orderId`,
  `PATCH .../orders/:orderId/status` `{ "status": "SHIPPED" }`, `GET .../customers`,
  `GET .../customers/:customerId`.

### Store settings and theme editor

**Settings** tab (`/stores/<id>/settings`), one card each, saved separately:

- **General:** name, storefront language, currency and status (active or inactive). Changing the
  currency does not convert product or shipping prices, and past orders keep their own
  currency. Stores cannot switch to or from DZD, because Algerian checkout uses wilaya delivery
  prices.
- **Logo:** upload, replace or remove. It replaces the store name in the storefront header.
- **Contact details:** email, phone and address, shown on the Contact page and in the footer.
  Empty fields are hidden.
- **Footer pages:** title and text of About, Terms, Privacy and Shipping and returns. "Reset to
  default text" fills in the default page in the store's language (useful after a language
  change).

**Design** tab: the theme editor works on a draft, shown in the preview, that customers only see
after **Publish design**. Besides the AI designer it edits all 9 theme colors (5 under "More
colors"), fonts, corners, spacing, header, product cards and footer, and the home page sections:
reorder, hide, remove, add (up to 12), and open a section to change its texts (empty means the
translated default), options and, for the hero, its own image.

API, all under `/api/stores/:storeId` for the store owner:

| Method and path                        | Body                                       | Does                               |
| -------------------------------------- | ------------------------------------------ | ---------------------------------- |
| `PATCH /`                              | `{ name?, language?, status?, currency? }` | General settings                   |
| `PATCH /settings`                      | `{ contact?, pages? }`                     | Contact details and footer pages   |
| `POST /uploads/images?folder=branding` | multipart `files`                          | Uploads a logo or theme image      |
| `PUT /logo`                            | `{ storageKey }`                           | Sets the logo to an uploaded image |
| `DELETE /logo`                         |                                            | Removes the logo and its file      |

Logo and section images must be files uploaded to the same store (`branding/<storeId>/` or
`products/<storeId>/`). The API builds their URLs from the storage key, so a theme or logo can
never point at an outside address.

### Product options (sizes, colors, volumes...)

A product can have one option, for example **Size** (S to 5XL) or **Volume** (10 ml, Bottle),
or two, such as **Size** and **Color**: then every combination ("M / Red") is a choice. Up to
30 choices per product. On **Add / Edit product**, the **Options** section has one-click lists
(_Clothing sizes_, _Perfume volumes_, _Colors_) or the owner's own values, typed as chips.
Values can be shown as **color dots**, picked with a color picker (common color names start
with their color). The choices table is built from the values, keeps what was typed when values
change, and has **Price for all** / **Stock for all**. Each choice has:

- a price of its own, or empty for the product's price (a 10 ml sample at 3,000 DZD and the
  bottle at the product's 23,000 DZD);
- its own stock. The product's stock becomes the total of its choices.

In the shop, the product page shows each option's values as buttons, or round color dots.
Values sold out with the other pick are crossed out (with size S picked, a color that has no S
left); with one option, each button shows its price when the prices differ. "Add to cart" /
"Order now" ask for every option first. Cards show **From 3,000 DZD** when the choices cost
different amounts. Two choices of one product are two cart lines.

Orders keep the choice as text ("Volume: 10 ml", "Size: M · Color: Red") with its price, so
editing or removing choices later never changes past orders. The choice appears on the order
page, the invoice, the order confirmation, the Google Sheet and the Stripe payment page. Stock
is taken from the choice when ordering and given back when an order is cancelled.

- Data: `product_variants` (label, `label2` for the second option, price or null, stock,
  position), `products.option_name` / `option2_name` / `swatches` (value to color),
  `order_items.variant_id` / `variant_label`.
- API: `variants`, `optionName`, `option2Name` and `swatches` on the product endpoints; cart
  and order lines take a `variantId`.
- Code: `frontend/src/components/products/ProductOptions.tsx`,
  `frontend/src/components/storefront/AddToCart.tsx`,
  `backend/src/modules/storefront/storefront.service.ts`.

### Packs

A pack sells several of the store's own products together for one price, for
example three 10 ml perfumes. On the **Products** page, **Add pack** opens the
product form in pack mode: search your products, then type the size or volume
of each in the pack (such as "10 ml"; the product's own choices are suggested)
and how many. Only the name and the reference (SKU) come from the product, so
the size does not need to exist as one of its choices. The owner sets the
pack's price and stock like any product.

- **Data:** a pack is a `Product` with `isPack = true`; its contents are
  `PackItem` rows (product, typed `size`, quantity), at most 10 products, at
  least 2 items in total. The same product may appear in two sizes. A pack has
  no choices of its own and cannot hold another pack.
- **Stock:** a pack is sold from its own stock; buying one does not change the
  stock of the products in it, and cancelling gives the pack back.
- **Orders:** the order line keeps the contents as text (`variantLabel`, such as
  "Naxos (10 ml) ×1 · Le Male (10 ml) ×1") and as JSON (`packContents`).
- **Rules:** a product that is in a pack cannot be deleted or turned into a pack
  until it is taken out of the pack (409 with the pack's name).
- **Shop:** pack cards show a "Pack" badge; the pack page lists its products
  with their sizes; each product page shows the packs it is in. A pack without
  its own pictures uses its products'.

### Banner pictures from tags

On **Create store**, owners type a few tags (up to 8, such as `clothes`, `streetwear`, a brand
name) and can tick "Generate a banner picture from my tags". Once the store exists, the server
asks Cloudflare Workers AI (`CLOUDFLARE_IMAGE_MODEL`, Leonardo Lucid Origin by default: a wide 1920 x 832 photo, falling back to FLUX.1 schnell squares if it fails) for a picture,
saves it in the store's branding folder and puts it in the home page banner with the **Photo
behind text** layout (`cover`): the photo fills the banner and the heading sits on its calm side,
over a soft fade (mirrored for right-to-left languages). The picture never contains text; the store name is the banner's heading. If it fails, the
store is still created and the owner can try again.

In the **Design** tab, the banner section has **Generate picture** with the same tags, which
puts a new picture in the draft. Tags are saved in the store settings (`settings.tags`).

- API: `POST /api/stores/:storeId/design/banner` with `{ tags, apply }` (5 per owner every 10
  minutes in production).
- Setup: `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` (a token with the Workers AI
  permission) in `backend/.env`. Without them the option is shown as not set up.
- Cloudflare's free plan allows 10,000 neurons a day, which is only a handful of wide Lucid Origin
  pictures. When it is spent, owners see "Today's free picture allowance is used up"; it comes
  back at midnight UTC. The Workers Paid plan removes the limit, or set `CLOUDFLARE_IMAGE_MODEL`
  to `@cf/black-forest-labs/flux-1-schnell` for many more (square, smaller) pictures a day.
- Code: `backend/src/modules/design/banner.ts`.

### Banner pictures and moving heading

In the **Design** tab, the hero section takes up to 6 pictures: the main one (uploaded or
made by AI) and up to 5 more uploaded with **Add pictures** (several files at once). With more
than one, the banner shows them in turn, changing every 5 seconds with a crossfade, in every
layout that shows a picture. **Heading motion: Moving** makes the banner heading scroll from
right to left in a loop; it stays still for visitors whose device asks for reduced motion.

- Theme: `image` (main picture), `slides` (the others) and `marquee` on the hero section.
- Code: `frontend/src/components/storefront/HeroSlides.tsx`, the `sf-marquee` styles in
  `frontend/src/app/globals.css`, `HeroImages` in `frontend/src/components/design/SectionEditor.tsx`.

### Meta Pixel

Owners can add a Meta (Facebook) Pixel ID when creating a store or later in **Settings → Meta
Pixel**. It is kept in the store settings (`settings.tracking.metaPixelId`, digits only).

- **Loading**: the pixel loads on every storefront page as soon as it opens (no cookie banner).
  The owner's draft preview never loads it. Stores selling in the EU may need their own consent
  notice under GDPR; that is the owner's responsibility.
- **Events**: `PageView` on every page (also page changes inside the shop), `ViewContent` on a
  product page, `Search`, `AddToCart`, `InitiateCheckout` (checkout page, or "Order now" in DZD
  stores) and `Purchase` on the confirmation page with the order total. Purchase carries the
  event ID `order-<storeId>-<number>` and is sent once per browser, so reloads are not counted.
- **Privacy**: product IDs, quantities, prices and the currency are sent; customer names, phones,
  emails and addresses never are.
- Code: `frontend/src/lib/meta-pixel.ts` and `frontend/src/components/storefront/MetaPixel.tsx`.

### Dashboards

- **Dashboard** (`/dashboard`): every store of the signed-in owner. Revenue (one figure per
  currency, since currencies cannot be added), orders, items sold, orders to ship and low-stock
  products; orders over time for all stores; orders per store; a table of stores with revenue,
  change, orders to ship and low stock; and the newest orders of every store.
- **Store overview** (`/stores/<id>`): revenue, orders, average order and items sold with the
  change against the period just before; revenue over time; orders by status; revenue by payment
  method; top 5 products by revenue; low-stock products; the newest orders.

Both offer the last 7 days, 30 days (default), 90 days (weekly bars) or 12 months (monthly bars),
chosen with `?range=7d|30d|90d|12m`. Days, weeks (from Monday) and months are in UTC.

Revenue counts every order except cancelled ones and card orders still waiting for payment. Cash
on delivery orders count from the moment they are placed. "Low stock" means an active product
with `LOW_STOCK_THRESHOLD` (default 5) or fewer left. "To ship" means a paid card order or a
pending cash order.

| Method and path                    | Does                                |
| ---------------------------------- | ----------------------------------- |
| `GET /api/stores/stats?range=`     | Figures for all stores of the owner |
| `GET /api/stores/:id/stats?range=` | Figures for one store               |

### Translations

Storefront text lives in `shared/src/locales/<code>.json`. `en.json` is the reference: every
other file is type-checked against it, so `npm run typecheck` fails when a key is missing.
Plural strings are objects keyed by `Intl.PluralRules` categories (`one`, `other`, and for
Arabic also `zero`, `two`, `few` and `many`; for Lithuanian `few` and `many`).

Store languages: English (`en`), Arabic (`ar`, right to left), French (`fr`), Spanish (`es`),
German (`de`), Portuguese (`pt`) and Lithuanian (`lt`). Storefront fonts load the
`latin-ext` subset too, so Lithuanian letters (ą, č, ė, š, ž...) use the theme font.

To add a language:

1. Add it to `SUPPORTED_LANGUAGES` in `shared/src/constants/languages.ts`, with its text
   direction and the currencies it offers (the first is the default).
2. Copy `en.json` to `<code>.json` and translate it.
3. Register the file in `shared/src/locales/index.ts`.
4. If Stripe's payment page speaks it, add the code to `stripeLocale` in
   `backend/src/lib/stripe.ts`.

## Tests and checks

- **Tests** (`npm test`, Vitest): order status rules, checkout validation (including Algerian
  phone numbers), the wilaya price file reader, custom domain rules, store image keys, the
  private address guard of the AI designer and the dashboard time windows. They need no
  database. Test files live in `src/__tests__/` of `shared` and `backend` and are left out of
  the builds.
- **Lint** (`npm run lint`): one `eslint.config.mjs` at the root with typescript-eslint, the
  Next.js rules and React Hooks rules for the frontend.
- **CI** (`.github/workflows/ci.yml`): every push to `main` and every pull request runs
  formatting, lint, types, tests and the production builds of the API and web app.

## Deploying

1. **Database:** PostgreSQL. Run `npm run db:deploy` on each release to apply migrations.
2. **API** (`backend`): `npm run build -w shared && npm run build -w backend`, then
   `npm start -w backend`. Set every variable of `backend/.env.example`; in production at least
   `NODE_ENV=production`, `DATABASE_URL`, a fresh random `JWT_SECRET`, `FRONTEND_URL`,
   `STOREFRONT_ROOT_DOMAIN=yourdomain.com` and `STOREFRONT_PROTOCOL=https`. Optional:
   `GEMINI_API_KEY`, `STRIPE_SECRET_KEY` with `STRIPE_WEBHOOK_SECRET` (webhook URL
   `https://yourdomain.com/api/payments/stripe/webhook`) and `GOOGLE_SERVICE_ACCOUNT_KEY_FILE`.
3. **Web app** (`frontend`): `npm run build -w frontend`, then `npm start -w frontend`, with
   `BACKEND_URL` (where the API answers, reachable from the web server only), the same
   `SESSION_COOKIE_NAME` as the API's `COOKIE_NAME`, and the same `STOREFRONT_ROOT_DOMAIN` and
   `STOREFRONT_PROTOCOL` as the API.
4. **DNS:** `yourdomain.com` and the wildcard `*.yourdomain.com` both point to the web app.
   The HTTPS certificate must cover the wildcard (a DNS challenge with Let's Encrypt, or your
   host's managed certificates). Custom domains need a certificate each: a proxy that issues
   them on demand (Caddy's on-demand TLS, or your host's custom domain feature) is the usual
   way.
5. **Uploads:** `backend/uploads/` must be kept between releases (a volume), or switch
   `STORAGE_DRIVER` to S3.

Only the web app needs to be public: it forwards `/api` and `/uploads` to the API.

## File uploads

Uploads go through the `StorageProvider` interface in `backend/src/storage/`. In development,
`LocalStorageProvider` writes to `backend/uploads/` and the API serves those files at `/uploads`.
`s3.storage.ts` describes how to add S3. Callers do not need to change.
