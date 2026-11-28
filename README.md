# gojerzy — local rides & private travel experiences

**Your Journey. Your Way.** · *Discover More. We Plan. You Explore.*

Website, booking platform and admin for gojerzy: **one private SUV and one dedicated driver-host** based in Jersey City, New Jersey, offering two services that share one calendar:

1. **Local Rides & Quick Trips** — everyday private rides around New Jersey and nearby cities, by request (`/local-rides`).
2. **Private Travel & Tours** — half-day and full-day trips, two- and three-day road trips, custom multi-day journeys and personalized itineraries (`/tours`, `/plan-your-trip`, `/experiences/*`, `/destinations`).

Airport transfers (EWR, JFK, LGA, PHL) remain available as a secondary service, with optional sightseeing after pickup.

- **Website** — homepage for both services, local rides page, private travel hub, 9 ready-made experiences, a 37-destination guide with official links, maps and distances, a trip planner and itinerary builder, airport pages, FAQ, contact and legal pages.
- **Booking** — six booking options (private day trip, two-day tour, three-day road trip, custom multi-day journey, airport transfer, point-to-point ride) plus local rides and custom itineraries. Google Places autocomplete and Google Maps route distance/time when configured; requests can also go out pre-written on WhatsApp or by phone.
- **One shared SUV calendar** — every request becomes a reservation window (with buffers, driver rest after multi-day trips, maintenance and personal blocks). The server checks for overlaps before confirming, under a transaction lock, and a PostgreSQL exclusion constraint makes overlapping confirmed bookings impossible to save.
- **Admin dashboard** — bookings by category (local rides, private day trips, multi-day tours, custom travel experiences, airport transfers), accept/decline with optional customer email, quotes, notes and full history, SUV calendar with blocks, destination / experience / pricing / vehicle management and photo uploads.
- **Notifications** — email to the business for each request and message; optional emails to the customer for receipt, quotes and status changes (only when they gave an email).
- **SEO** — unique titles and descriptions, canonical URLs, Open Graph tags, JSON-LD (LocalBusiness, Service, FAQPage, TouristTrip, TouristDestination, BreadcrumbList), sitemap.xml and robots.txt written into static HTML at build time; moved pages redirect permanently.

Nothing is invented: phone, WhatsApp, email, hours, prices, policies, vehicle capacity, amenities, child seats and reviews stay hidden (or show "Request Your Fare" / "Request a Custom Quote" / "confirmed when you book") until you set them. Drive times are only shown from Google Maps; without it the site shows straight-line distance.

> **November 2026 upgrade** — what changed, migrations, configuration and test results: [docs/UPGRADE_REPORT.md](docs/UPGRADE_REPORT.md).

---

## Contents

- [Tech stack](#tech-stack)
- [Repository layout](#repository-layout)
- [Run it locally](#run-it-locally)
- [Publish to GitHub](#publish-to-github)
- [Configuration](#configuration)
- [Launch checklist](#launch-checklist)
- [Editing content](#editing-content)
- [Tests and builds](#tests-and-builds)
- [Deployment](#deployment) — full guide in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- [API](#api) — full reference in [docs/API.md](docs/API.md)
- [Security](#security)

## Tech stack

| Part | Tools |
| --- | --- |
| Frontend | React 19, Vite 8, TypeScript, Tailwind CSS 4, React Router 7, Lucide icons, Overpass font (self-hosted) |
| Backend | Node.js 20.12+ / 22, Express 5, PostgreSQL 14+, Zod validation, JWT auth, bcrypt, Nodemailer (SMTP), express-rate-limit, Helmet |
| Integrations | Google Maps JavaScript API + Places API (New) + Routes API (all optional), WhatsApp click-to-chat, tel: links, SMTP email |
| Testing | Vitest, Supertest against a real PostgreSQL database |

No UI kit, state library or form library — the frontend has five runtime dependencies.

## Repository layout

```
gojerzy/
├── frontend/                 React website + admin dashboard
│   ├── src/
│   │   ├── config/           site.ts (env-driven business info), policies.ts, vehicles.ts (the one SUV)
│   │   ├── content/          destinations, experiences, interests, services, airports, FAQs, photos, testimonials
│   │   ├── components/       layout, booking (forms, summary, availability), maps, travel, vehicle, brand, ui
│   │   ├── pages/            public pages (lazy-loaded)
│   │   ├── admin/            admin dashboard (separate lazy-loaded bundle)
│   │   ├── lib/              booking model + validation, trip planner, WhatsApp messages, API client, Google Places/Routes, geo
│   │   ├── hooks/            page metadata, site settings, session storage
│   │   └── seo/meta.ts       titles, descriptions and structured data for every route
│   ├── scripts/prerender-seo.ts   writes per-route HTML, sitemap.xml, robots.txt after build
│   ├── public/               favicon (add your own photos under public/images)
│   ├── vercel.json
│   └── .env.example
├── backend/                  Express API
│   ├── src/
│   │   ├── routes/           public.ts (bookings, availability, fare estimate, destinations, experiences…), admin.ts
│   │   ├── middleware/       auth, rate limits, validation, errors
│   │   ├── services/         availability (shared SUV calendar), fare, itinerary, operations, uploads, email, settings
│   │   ├── lib/              Zod schemas, references, time (America/New_York), row mappers
│   │   ├── db/               pool, migration runner, migrations/*.sql
│   │   └── scripts/createAdmin.ts
│   ├── tests/                API + unit tests
│   └── .env.example
├── deploy/                   nginx site, PM2 process file, test-DB init script
├── docs/                     API.md, DEPLOYMENT.md
├── .github/workflows/ci.yml  type check, tests (with Postgres), production build
├── docker-compose.yml        local PostgreSQL
└── netlify.toml
```

## Run it locally

**You need:** Node.js 20.12 or newer (22 recommended) and PostgreSQL 14+ (or Docker).

```bash
# 1. Install everything (npm workspaces: frontend + backend)
npm install

# 2. Start PostgreSQL — Docker is easiest (also creates the gojerzy_test database)
docker compose up -d
#    …or with your own Postgres:
#    createuser gojerzy -P   (password: gojerzy)
#    createdb gojerzy -O gojerzy && createdb gojerzy_test -O gojerzy

# 3. Configure
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
#    In frontend/.env set:  VITE_API_URL=http://localhost:4000/api
#    In backend/.env set a JWT_SECRET (see below)

# 4. Create tables and your admin login
npm run db:migrate
npm run admin:create -- --email you@example.com --name "Your Name"   # prompts for a password (12+ chars)

# 5. Run the API and the website (two terminals)
npm run dev:api     # http://localhost:4000
npm run dev:web     # http://localhost:5173  — admin at /admin
```

Generate a JWT secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

The website also runs **without the backend**: leave `VITE_API_URL` empty and booking requests go through WhatsApp and phone only (the online submit button and admin are hidden).

### Publish to GitHub

```bash
git init -b main
git add .
git commit -m "gojerzy website, booking API and admin"
git remote add origin https://github.com/<your-account>/gojerzy.git
git push -u origin main
```

`.gitignore` already excludes `node_modules`, builds and every `.env` file, and CI fails if a `.env` is ever committed.

## Configuration

### Frontend (`frontend/.env`) — public values, compiled into the website

| Variable | Purpose |
| --- | --- |
| `VITE_SITE_URL` | Live URL, e.g. `https://www.gojerzy.com`. Used for canonical URLs, sitemap and structured data. |
| `VITE_API_URL` | API base including `/api`, e.g. `https://api.gojerzy.com/api` or `/api` behind nginx. Empty = no backend. |
| `VITE_BUSINESS_PHONE` | Phone in E.164 format (`+12015550123`). Enables click-to-call buttons. |
| `VITE_WHATSAPP_NUMBER` | Digits with country code (`12015550123`). Enables WhatsApp buttons and "Book through WhatsApp". |
| `VITE_BUSINESS_EMAIL` | Public email. |
| `VITE_BUSINESS_CITY`, `VITE_BUSINESS_REGION` | Defaults: Jersey City, NJ. |
| `VITE_BUSINESS_HOURS` | Free text, e.g. "Mon–Sat, 8 AM – 8 PM". Only hours you actually keep. |
| `VITE_INSTAGRAM_URL`, `VITE_FACEBOOK_URL`, `VITE_GOOGLE_REVIEWS_URL` | Optional links. |
| `VITE_GOOGLE_MAPS_API_KEY` | Browser key for address suggestions, maps and driving routes. Restrict it to your domains and to the three APIs below. |
| `VITE_ROUTER_MODE` | `browser` (default) or `hash` for static hosts without rewrites. |

Anything left empty is hidden. Once the API is running, contact details and policies saved in **Admin → Settings**, and vehicle, service-area and pricing details saved in **Admin → Vehicle & availability / Pricing**, override these values without a rebuild.

### Backend (`backend/.env`) — secrets, server only

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string. `DATABASE_SSL=true` for managed databases (RDS). |
| `JWT_SECRET` | 32+ random characters. The server refuses to start in production with the example value. |
| `JWT_EXPIRES_IN` | Admin session length (default `8h`). |
| `CORS_ORIGINS` | Comma-separated website origins allowed to call the API. |
| `TRUST_PROXY` | `1` behind nginx or a load balancer, so rate limits see real visitor IPs. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Any SMTP provider (Amazon SES, SendGrid, Mailgun, Google Workspace). Without them, email is skipped and requests are still saved. |
| `BUSINESS_NOTIFY_EMAIL` | Where booking requests and messages are emailed. |
| `SEND_CUSTOMER_ACK` | `true`/`false` — "we received your request" email to customers. |
| `SITE_URL` | Website URL, used for the "open in admin" link in emails. |
| `UPLOAD_DIR` | Folder for admin photo uploads (default `backend/uploads`, git-ignored). Use a persistent disk in production. |
| `PUBLIC_API_URL` | Optional public API address used to build upload URLs, e.g. `https://api.gojerzy.com`. Defaults to the request's own address. |

### Google Maps / Places

1. In Google Cloud Console, enable **Maps JavaScript API**, **Places API (New)** and **Routes API**.
2. Create an API key. Under *Application restrictions* choose **Websites** and add `https://www.gojerzy.com/*`, `https://gojerzy.com/*` and `http://localhost:5173/*`. Under *API restrictions* allow only those three APIs.
3. Put it in `VITE_GOOGLE_MAPS_API_KEY`.

| Feature | With a key | Without a key |
| --- | --- | --- |
| Address fields | Google Places suggestions | Plain text |
| Local ride form | Driving distance and time (and a fare estimate if you switch one on) | Fare by request |
| Destination pages | Driving distance/time from your starting point + interactive map | Straight-line distance + "Open in Google Maps" link |
| Trip planner | Driving times per stop + route map | Rough estimates clearly marked "≈" + schematic map |

Billing note: Maps loads only on pages that need it, routes are cached per page view, and the planner recomputes a day's route only when its stops change.

## Launch checklist

Before going live, fill in the things only the business can confirm:

- [ ] **Contact details** — phone, WhatsApp, email, hours (env vars or Admin → Settings).
- [ ] **Policies** — cancellation, changes, flight delays/waiting time, payment methods, luggage, child seats (Admin → Settings). Until set, pages say these are confirmed with each booking.
- [ ] **Your SUV** — Admin → Vehicle & availability: seats, luggage space, amenities, child seats and a real photo. Until set, the site says "confirmed when you book" and shows an illustration.
- [ ] **Calendar rules** — buffer time, local ride / airport / half-day / full-day lengths, multi-day end time, driver rest, and whether busy times are shown to customers.
- [ ] **Service area** — summary, towns and starting point (used for distances and as the planner's default start).
- [ ] **Pricing** — Admin → Pricing: local fare rates (estimates stay off until you switch them on), "from" prices for trips, inclusions and exclusions. Leave blank to keep "Request Your Fare" / "Request a Custom Quote".
- [ ] **Destinations and experiences** — review the text, official links and photos (Admin → Destinations / Experiences). Several destination photos were selected by their Unsplash location tags and haven't been checked by eye — replace any you don't like, and add a photo for Palisades Interstate Park (currently a designed placeholder).
- [ ] **Reviews** — add genuine reviews only, with permission, to `frontend/src/content/testimonials.ts`, or set `VITE_GOOGLE_REVIEWS_URL`.
- [ ] **Privacy page** — `frontend/src/pages/PrivacyPage.tsx` describes what the site does; have it reviewed for your requirements.
- [ ] **Email** — configure SMTP and send yourself a test booking.
- [ ] **Licensing and insurance** — before accepting paid rides or tours, confirm the commercial passenger transportation, insurance, driver authorization and tour-operation requirements in New Jersey, New York, Pennsylvania and every other state you'll drive in. The website makes no claim about licensing.

## Editing content

Most day-to-day content is editable in the admin. The built-in text lives in plain TypeScript files:

| What | Admin | File |
| --- | --- | --- |
| Destinations (37) | Destinations | `frontend/src/content/destinations.ts` |
| Ready-made experiences (9) | Experiences | `frontend/src/content/experiences.ts` |
| Vehicle, calendar rules, service area | Vehicle & availability | `frontend/src/config/vehicles.ts` (defaults) |
| Prices, inclusions, exclusions | Pricing | — |
| Contact details, policies | Settings | `frontend/src/config/policies.ts` |
| Services | — | `frontend/src/content/services.ts` |
| Airports | — | `frontend/src/content/airports.ts` |
| FAQ | — | `frontend/src/content/faqs.ts` |
| Photos | upload per destination/experience/vehicle | `frontend/src/content/images.ts` |
| Page titles & descriptions | — | `frontend/src/seo/meta.ts` |

Admin edits override the built-in version for the same slug; blank fields keep the website text. New destinations and experiences added in the admin get their own pages. Built-in pages also get prerendered SEO HTML; admin-only additions are rendered by the app.

## Tests and builds

```bash
npm test             # backend API tests (needs gojerzy_test DB) + frontend unit tests
npm run typecheck    # both workspaces
npm run build        # backend → backend/dist, frontend → frontend/dist (with SEO pages)
```

The API tests run against a real PostgreSQL database (`TEST_DATABASE_URL`, default `postgres://gojerzy:gojerzy@localhost:5432/gojerzy_test`) and **wipe it on every run** — never point it at production. They cover booking validation (all booking types, past dates, round trips, impossible dates, spam trap, v1 payloads), email content and HTML escaping, admin authentication, booking status changes and history, search, destinations, experiences, settings, pricing and fare estimates, quotes, photo uploads, CORS, security headers, rate limiting — and the shared SUV calendar: overlaps with buffers, multi-day trips and driver rest, maintenance/personal blocks, simultaneous confirmations (only one wins), the database-level exclusion constraint, cancel/decline freeing time, and public busy times that reveal no customer details. Frontend unit tests cover the booking model, WhatsApp messages, destination/experience merging and the trip planner.

GitHub Actions (`.github/workflows/ci.yml`) runs type checks, all tests against a Postgres service and the production build on every push and pull request.

## Deployment

Recommended setups (details, domains, HTTPS and troubleshooting in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)):

1. **Everything on one AWS EC2 server** — nginx serves the website and proxies `/api` to Node (PM2), PostgreSQL on the server or RDS. Set `VITE_API_URL=/api`.
2. **Website on Vercel or Netlify + API on EC2** — set `VITE_API_URL=https://api.yourdomain.com/api` and add the website origin to `CORS_ORIGINS`.
3. **Website only (no backend)** on Vercel or Netlify — WhatsApp and phone booking.

## API

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | — | Health and database check |
| GET | `/api/public/settings` | — | Contact, policies, vehicle, service area, published prices |
| GET | `/api/public/destinations` (alias `/api/public/tours`) | — | Visible destinations with admin edits |
| GET | `/api/public/experiences` | — | Visible experiences with admin edits |
| GET | `/api/public/availability?from&to` | — | Busy periods of the SUV (times only) |
| POST | `/api/public/fare-estimate` | — | Local fare estimate, when the owner enabled it |
| POST | `/api/bookings` | — | Create a request (v2 booking types; v1 payloads still accepted) → `{ reference }`, or 409 if the SUV is reserved |
| POST | `/api/contact` | — | Send a contact message |
| POST | `/api/admin/auth/login` | — | Admin sign-in → JWT |
| GET/PATCH | `/api/admin/bookings[/:id]` | Bearer | List (status/category/search), view with reservations/quotes/itinerary, accept/decline/cancel |
| PUT | `/api/admin/bookings/:id/reservations` | Bearer | Adjust SUV reservation times |
| POST · PATCH | `/api/admin/bookings/:id/quotes` · `/api/admin/quotes/:id` | Bearer | Create, send (email), mark accepted/declined |
| GET · POST · DELETE | `/api/admin/schedule` · `/schedule/blocks[/:id]` · `/schedule/check` | Bearer | Shared calendar, blocks, conflict check |
| GET/POST/PUT/DELETE | `/api/admin/destinations[/:id]` (alias `/tours`) | Bearer | Manage destinations |
| GET/POST/PUT/DELETE | `/api/admin/experiences[/:id]` | Bearer | Manage experiences |
| GET/PUT | `/api/admin/operations`, `/api/admin/pricing`, `/api/admin/settings` | Bearer | Vehicle & calendar rules, pricing, contact & policies |
| POST | `/api/admin/uploads` | Bearer | Upload a JPEG/PNG/WebP photo (≤ 5 MB) |
| GET | `/api/admin/stats`, `/api/admin/messages` | Bearer | Dashboard counts, contact messages |

Full request/response reference: [docs/API.md](docs/API.md).

## Security

- Secrets live only in `backend/.env` on the server (git-ignored; CI fails if a `.env` is committed). The frontend only ever receives public values.
- All input is validated server-side with Zod; SQL uses parameterized queries; user text is HTML-escaped in emails.
- Admin passwords are hashed with bcrypt (cost 12); sign-in responses don't reveal whether an email exists; JWTs are HS256 with issuer/audience checks and expire after 8 hours by default.
- Rate limits: 10 booking requests per hour, 5 contact messages per 15 minutes and 10 failed sign-ins per 15 minutes per IP.
- Helmet security headers, strict CORS allowlist, 200 KB JSON body limit (itineraries), hidden spam-trap field on public forms, admin pages marked `noindex` and disallowed in robots.txt.
- Uploads: admin-only, checked by file signature (not just the declared type), random file names, served with `nosniff`, 5 MB limit.
- Availability: public busy times are merged so they never reveal individual bookings; confirmations take a transaction-level advisory lock and are backed by a PostgreSQL exclusion constraint.
