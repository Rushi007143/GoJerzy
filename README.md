# gojerzy — private rides, airport transfers & tours

**Your Journey. Your Way.**

Website and booking platform for gojerzy, a private transportation and tour service based in Jersey City, New Jersey, serving New Jersey, New York City and nearby destinations.

- **Website** — homepage, 6 service pages, 4 airport landing pages, 14 destination/tour pages, service areas, about, FAQ, contact and privacy pages.
- **Booking** — a 5-step booking request form (journey → passengers → details → review → send) with Google Places address suggestions, validation and a summary. Visitors can submit the request online, send it pre-written on WhatsApp, or call.
- **Admin dashboard** — secure sign-in, booking list with search and filters, status updates (New, Pending, Confirmed, Completed, Cancelled) with a history log, contact messages, tour pricing and visibility, and editable contact details and policies.
- **Notifications** — email to the business for each booking and message, plus an optional "we received your request" email to the customer.
- **SEO** — unique titles and descriptions, canonical URLs, Open Graph tags, JSON-LD (LocalBusiness, Service, FAQPage, TouristTrip, BreadcrumbList), sitemap.xml and robots.txt, all written into static HTML at build time.

Nothing is invented: phone, WhatsApp, email, hours, prices, policies, vehicle capacity and reviews stay hidden (or show a neutral "confirmed when you book" message) until you set them.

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
| Integrations | Google Maps JavaScript API + Places API (New), WhatsApp click-to-chat, tel: links, SMTP email |
| Testing | Vitest, Supertest against a real PostgreSQL database |

No UI kit, state library or form library — the frontend has five runtime dependencies.

## Repository layout

```
gojerzy/
├── frontend/                 React website + admin dashboard
│   ├── src/
│   │   ├── config/           site.ts (env-driven business info), policies.ts, vehicles.ts
│   │   ├── content/          services, airports, destinations, FAQs, service areas, photos, testimonials
│   │   ├── components/       layout (header, footer, floating contact), booking, brand, ui
│   │   ├── pages/            public pages (lazy-loaded)
│   │   ├── admin/            admin dashboard (separate lazy-loaded bundle)
│   │   ├── lib/              booking validation, WhatsApp message builder, API client, Google Places
│   │   ├── hooks/            page metadata, site settings, session storage
│   │   └── seo/meta.ts       titles, descriptions and structured data for every route
│   ├── scripts/prerender-seo.ts   writes per-route HTML, sitemap.xml, robots.txt after build
│   ├── public/               favicon (add your own photos under public/images)
│   ├── vercel.json
│   └── .env.example
├── backend/                  Express API
│   ├── src/
│   │   ├── routes/           public.ts (bookings, contact, settings, tours), admin.ts
│   │   ├── middleware/       auth, rate limits, validation, errors
│   │   ├── services/         email, settings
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
| `VITE_BUSINESS_HOURS` | Free text, e.g. "Open 24 hours, 7 days a week". |
| `VITE_INSTAGRAM_URL`, `VITE_FACEBOOK_URL`, `VITE_GOOGLE_REVIEWS_URL` | Optional links. |
| `VITE_GOOGLE_MAPS_API_KEY` | Browser key for address suggestions. Restrict it to your domains. |
| `VITE_ROUTER_MODE` | `browser` (default) or `hash` for static hosts without rewrites. |

Anything left empty is hidden. Once the API is running, contact details and policies saved in **Admin → Settings** override these values without a rebuild.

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

### Google Maps / Places

1. In Google Cloud Console, enable **Maps JavaScript API** and **Places API (New)**.
2. Create an API key. Under *Application restrictions* choose **Websites** and add `https://www.gojerzy.com/*`, `https://gojerzy.com/*` and `http://localhost:5173/*`. Under *API restrictions* allow only those two APIs.
3. Put it in `VITE_GOOGLE_MAPS_API_KEY`. Without a key, address fields are plain text inputs.

## Launch checklist

Before going live, fill in the things only the business can confirm:

- [ ] **Contact details** — phone, WhatsApp, email, hours (env vars or Admin → Settings).
- [ ] **Policies** — cancellation, changes, flight delays/waiting time, payment methods, luggage, child seats (Admin → Settings, or `frontend/src/config/policies.ts`). Until set, the FAQ says these are confirmed with each booking.
- [ ] **Vehicles** — in `frontend/src/config/vehicles.ts`, set seats and bags for your actual vehicles and remove any type you don't offer. Add a `photo` of your real vehicle.
- [ ] **Prices** — set "from" prices per tour in Admin → Tours, or leave them hidden.
- [ ] **Photos** — the default destination photos are free-license Unsplash images loaded from Unsplash's CDN. Replace any with your own in `frontend/src/content/images.ts`.
- [ ] **Reviews** — add genuine reviews only, with permission, to `frontend/src/content/testimonials.ts`, or set `VITE_GOOGLE_REVIEWS_URL`.
- [ ] **Privacy page** — `frontend/src/pages/PrivacyPage.tsx` describes what the site does; have it reviewed for your requirements.
- [ ] **Email** — configure SMTP and send yourself a test booking.
- [ ] **Licensing** — make sure your business has the New Jersey / New York permits and insurance required for paid passenger transport before taking bookings.

## Editing content

All copy lives in plain TypeScript files — no CMS needed:

| What | File |
| --- | --- |
| Services | `frontend/src/content/services.ts` |
| Airports (drive times, notes, SEO) | `frontend/src/content/airports.ts` |
| Destinations / tours | `frontend/src/content/destinations.ts` |
| FAQ | `frontend/src/content/faqs.ts` |
| Service areas | `frontend/src/content/serviceAreas.ts` |
| Photos | `frontend/src/content/images.ts` |
| Page titles & descriptions | `frontend/src/content/*` `seo` fields and `frontend/src/seo/meta.ts` |

To add a tour without a code change, use **Admin → Tours → Add tour**: it appears on the Tours page with its own URL. To add a new built-in destination with full content, add it to `destinations.ts` and a matching row in a new migration (copy `backend/src/db/migrations/002_seed_tours.sql`).

## Tests and builds

```bash
npm test             # backend API tests (needs gojerzy_test DB) + frontend unit tests
npm run typecheck    # both workspaces
npm run build        # backend → backend/dist, frontend → frontend/dist (with SEO pages)
```

The API tests run against a real PostgreSQL database (`TEST_DATABASE_URL`, default `postgres://gojerzy:gojerzy@localhost:5432/gojerzy_test`) and **wipe it on every run** — never point it at production. They cover booking validation (past dates, round trips, impossible dates, spam trap), email content and HTML escaping, admin authentication, booking status changes and history, search, tours, settings, CORS, security headers and rate limiting.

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
| GET | `/api/public/settings` | — | Contact details and policies set in admin |
| GET | `/api/public/tours` | — | Visible tours with prices |
| POST | `/api/bookings` | — | Create a booking request → `{ reference }` |
| POST | `/api/contact` | — | Send a contact message |
| POST | `/api/admin/auth/login` | — | Admin sign-in → JWT |
| GET/PATCH | `/api/admin/bookings[/:id]` | Bearer | List, view, update status/notes |
| GET | `/api/admin/stats` | Bearer | Dashboard counts and upcoming rides |
| GET/PATCH | `/api/admin/messages[/:id]` | Bearer | Contact messages |
| GET/POST/PUT/DELETE | `/api/admin/tours[/:id]` | Bearer | Manage tours |
| GET/PUT | `/api/admin/settings` | Bearer | Contact details and policies |

Full request/response reference: [docs/API.md](docs/API.md).

## Security

- Secrets live only in `backend/.env` on the server (git-ignored; CI fails if a `.env` is committed). The frontend only ever receives public values.
- All input is validated server-side with Zod; SQL uses parameterized queries; user text is HTML-escaped in emails.
- Admin passwords are hashed with bcrypt (cost 12); sign-in responses don't reveal whether an email exists; JWTs are HS256 with issuer/audience checks and expire after 8 hours by default.
- Rate limits: 10 booking requests per hour, 5 contact messages per 15 minutes and 10 failed sign-ins per 15 minutes per IP.
- Helmet security headers, strict CORS allowlist, 20 KB request body limit, hidden spam-trap field on public forms, admin pages marked `noindex` and disallowed in robots.txt.
