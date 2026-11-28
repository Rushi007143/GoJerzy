# gojerzy upgrade — Local Rides + Private Travel & Tours (one SUV)

This document records the repository audit, the implementation plan and the delivery report for the November 2026 upgrade. The upgrade was made **in place** on the existing codebase; nothing was rebuilt from scratch.

## Phase 1 — Audit of the existing repository

| Area | What existed | Reused / changed |
| --- | --- | --- |
| Frontend | React 19 + Vite 8 + TypeScript + Tailwind 4 + React Router 7. Content in `frontend/src/content/*.ts`, config in `frontend/src/config/*`, lazy-loaded pages, admin as a separate lazy bundle. | Kept the architecture, components (Button, PageHero, SmartImage, Section, AddressInput, RouteLine, Accordion, CtaPanel, Stepper, Counter, BookingSummary) and design tokens. |
| Pages | Home, Services + 6 service pages, 4 airport pages, Tours (destination list), 14 destination pages (`/tours/:slug`), Book (5-step wizard), About, Contact, FAQ, Service areas, Privacy, 404, Admin. | All URLs preserved. `/services/local-rides` now redirects to the new `/local-rides`; `/tours` became the Private Travel & Tours hub (destinations moved to `/destinations`, destination pages stay at `/tours/:slug`). |
| Booking workflow | Wizard → `POST /api/bookings` → reference `GJZ-XXXXXX`, WhatsApp/phone alternatives, status `new`. | Extended with booking types, categories, itineraries, availability checks. Old payloads (`serviceType`) are still accepted. |
| Backend | Express 5, Zod validation, JWT admin auth, bcrypt, rate limits, Helmet, CORS allowlist, Nodemailer, SQL migrations runner. | Same structure; new routes and services added alongside. Auth unchanged. |
| Database | `admin_users`, `bookings`, `booking_status_history`, `contact_messages`, `tours` (destination overrides), `settings` (JSON). | Migrations 003–004 extend `bookings`, `tours` and `booking_status_history` and add `vehicle_schedule`, `booking_itinerary_days`, `booking_itinerary_stops`, `booking_quotes`, `experiences`. Existing rows are back-filled, never deleted. |
| Admin | Dashboard, bookings list/detail with status + history, messages, tours (price/visibility), settings (contact + policies), account. | Extended: categories, reservations/calendar, quotes, destinations, experiences, pricing, vehicle and availability settings. |
| Integrations | Google Places (New) autocomplete, WhatsApp click-to-chat, tel: links, SMTP email. | Added Google Routes (distance/duration) and Google Maps for itinerary maps, both optional with fallbacks. |
| Deployment | Vercel, Netlify, EC2 (nginx + PM2), GitHub Actions CI. | Same; redirect rules added for the moved URL. |

**Gaps found against the new brief:** no notion of a single vehicle or schedule; no conflict detection; family van offered; no local-ride form, pricing configuration, quotes, packages, itinerary builder or destination management; hard-coded drive-time estimates (replaced by Google-computed times or straight-line distances).

## Phase 2 — Implementation plan

1. **Homepage** — "Every Ride. Every Adventure." with two service cards; quick local ride; Plan Your Perfect Journey; experiences by length; destinations; one-SUV showcase; Plan / Ride / Explore; custom journey CTA; airports as a secondary service; FAQ; final CTA.
2. **Local Rides** — `/local-rides` page and form (stops, luggage, optional email), route distance and duration via Google when configured, fare estimate only when the owner enables it, otherwise "Request your fare".
3. **Private Travel & Tours** — `/tours` hub, `/experiences/:slug` packages (9 ready-made trips), `/destinations` directory with 37 destinations.
4. **One-SUV availability** — `vehicle_schedule` table holding booking reservations and manual blocks, PostgreSQL exclusion constraint on active time ranges, transaction-level advisory lock, configurable buffers and rest periods, checks on request and on confirmation.
5. **Booking workflow** — wizard starts with the six trip types; private trips collect dates, days, destinations, preferences and accommodation; multi-day arrangements explained.
6. **Itinerary builder** — `/plan-your-trip`: suggested itinerary from answers (rule-based, clearly labelled), add/remove/reorder stops, assign days, meal/rest stops, adjustable times, map, save as booking request.
7. **Destination directory** — filters by region and category, Google-computed drive times, official links, maps links, suggested combinations.
8. **Admin** — categories, accept/decline, reservation editing with conflict feedback, quotes, calendar with blocks, destinations, experiences, pricing, vehicle and availability settings.
9. **Database migrations** — 003 (booking categories and trip fields, status `declined`, history event types, SUV schedule, itineraries, quotes, extended destinations, experiences), 004 (seed 23 destinations and 9 experiences).
10. **SEO** — new routes with unique metadata and structured data, sitemap, redirects for moved URLs, no thin duplicates (Princeton and Princeton University, New Hope and Bucks County, Queens and Flushing Meadows are combined into single, substantial pages).

## Phase 5 — Delivery report

### What was implemented

**Two services, one SUV**

- **Homepage** rebuilt around both services: "Every Ride. Every Adventure." with two guide-sign service cards (Book a Quick Ride / Plan Your Journey), then the 14 recommended sections in order — quick local ride form, Plan Your Perfect Journey (length + interests → suggested itinerary), popular experiences, destination explorer by region, the one-SUV showcase, Plan / Ride / Explore with the driver-host explanation, 1-/2-/3-day trips, Customize Your Own Journey, airport transfers (secondary), genuine reviews only (hidden while empty), FAQ and a two-service closing CTA.
- **Local Rides** (`/local-rides`) — hero and copy from the brief; request form with pickup, drop-off, up to 10 stops, date, time, passengers, optional luggage, name, phone, optional email and instructions. Google Places autocomplete and Google Maps distance/duration when configured; fare estimate only if the owner switches it on; otherwise "Request your fare". WhatsApp and call buttons; live "SUV already reserved at this time" notice when the owner publishes availability; clear request-vs-confirmed wording; no instant-pickup or 24/7 claims.
- **Private Travel & Tours** (`/tours`) — the six booking options, nine ready-made experiences, how multi-day trips work (vehicle and driver, rest, overnight arrangements, accommodation, extra costs, individual pricing), "Request a Custom Quote" with owner-set inclusions/exclusions.
- **Experiences** (`/experiences/:slug`) — A–I from the brief as day-by-day route strips with suggested visit times, walking / separate ticket / transit markers, optional stops, map, "Book this experience" and "Customize it" (loads into the planner).
- **Destination guide** (`/destinations`, detail pages kept at `/tours/:slug`) — 37 destinations across New Jersey, New York, Pennsylvania and further afield (14 existing + 23 new). Each has photo (or designed placeholder), location, categories, why visit, recommended duration, best season, activities, nearby places, planning tips, official website (checked during this work), Google Maps link, coordinates, suggested combinations, experiences that include it, distance from the configured starting point (Google driving time when configured, otherwise straight-line distance) and a booking button. Filters by region, trip type and text search. Princeton/Princeton University, New Hope/Bucks County and Queens/Flushing Meadows are single pages to avoid thin duplicates.
- **Plan Your Trip** (`/plan-your-trip`) — planner questions (start, destinations, days incl. custom, travelers, experience types, pace) produce a suggested itinerary from curated data (rule-based and labelled as such, not AI). The builder lets customers add/remove/reorder stops, move stops between days, add/remove days, add meal breaks, rest stops and their own stops, set stay lengths, "not before" times and each day's pickup time, see each day on a map with day length, driving time and a warning for days over 10 hours, then send the plan (dates, luggage, accommodation, budget, contact, requests) as one request.
- **Booking wizard** (`/book`) — starts with the six booking options; private trips collect start, dates, days, destinations, other stops, preferences, pace, accommodation and budget; airport transfers collect airport, pickup/drop-off, flight and optional sightseeing after pickup; multi-day arrangements explained in the form. Old links (`?service=…`) still work.
- **One SUV everywhere** — family van removed from forms, content, SEO and illustrations; a single configurable SUV (seats, bags, amenities, child seats, photo) that shows "confirmed when you book" until the owner fills it in.
- **WhatsApp messages** — structured with name, booking type, pickup, destinations, date and time, passengers, duration, airport details, preferences, itinerary and instructions.

**Shared availability (backend)**

- Every request gets reservation windows: local rides and airport transfers use the Google route time when available (otherwise configurable defaults) plus extra time per stop; day trips use the half/full-day length; multi-day trips run to the configured end time on the last day; custom single-day itineraries use the planned stop and travel times. Buffers are added before and after, and driver rest after multi-day trips.
- Requests are rejected at submission (409, with busy times but no customer details) if they overlap a confirmed booking or block. Pending requests don't hold the SUV.
- Confirming (or editing the times of a confirmed booking, or adding a block) takes a transaction-level advisory lock, checks every active reservation and block, and fails with a clear 409 listing what it overlaps. A PostgreSQL exclusion constraint on active ranges makes overlapping reservations impossible to store even if two servers race. Declining, cancelling or deleting frees the time.
- Public availability endpoint merges busy periods so individual bookings can't be identified; the owner can switch it off.

**Admin**

- Bookings: category filter and labels (Local rides, Private day trips, Multi-day tours, Custom travel experiences, Airport transfers), dashboard counts of open requests by type, full request details incl. itinerary, Accept & confirm / Decline with reason and optional customer email, SUV reservation times with "Adjust times", quotes (draft → email to customer → accepted/declined/withdrawn), internal notes and a history log of status changes, notes, quotes, emails and reservation changes.
- SUV calendar: month view of confirmed bookings, open requests and blocks; day detail; block maintenance / personal / rest / other time; "check availability" for any period.
- Destinations: edit every content field, location, coordinates, official link, categories, photo (upload or URL) and alt text, visibility, featuring, price; add new destinations.
- Experiences: edit text, photo, days and stops (destination link, suggested minutes, optional / on foot / ticket / transit flags), price, visibility; reset to the website version; add new experiences.
- Pricing: local base/minimum/per-mile/per-minute/waiting/extra stop/night surcharge/long-distance rates and special-trip note; half-day, full-day, two-day, three-day, airport, point-to-point, additional hour/mile/stop prices; inclusions and exclusions. Nothing is shown until set and switched on.
- Vehicle & availability: SUV details, calendar rules, public availability switch, service area and starting point.

**SEO** — new pages with unique titles, descriptions, canonical URLs, breadcrumbs and structured data (TouristDestination and TouristTrip with geo coordinates and official links); 66 prerendered pages in the sitemap; permanent redirects for moved addresses on Vercel, Netlify and nginx plus in-app fallbacks; keyword-targeted copy for local rides and private travel without duplicate pages.

### Files

**Created (32)** — backend: `db/migrations/003_one_suv_platform.sql`, `db/migrations/004_seed_destinations_experiences.sql`, `services/availability.ts`, `services/fare.ts`, `services/itinerary.ts`, `services/operations.ts`, `services/uploads.ts`, `tests/platform.test.ts`. Frontend: `pages/LocalRidesPage.tsx`, `pages/PlanTripPage.tsx`, `pages/DestinationsPage.tsx`, `pages/ExperiencePage.tsx`, `admin/pages/CalendarPage.tsx`, `admin/pages/ExperiencesAdminPage.tsx`, `admin/pages/PricingPage.tsx`, `admin/pages/VehiclePage.tsx`, `components/booking/{LocalRideForm, Fields, AvailabilityNotice, RequestConfirmation}.tsx`, `components/maps/{TripMap, RouteFacts}.tsx`, `components/travel/{ExperienceCard, DayTimeline}.tsx`, `components/vehicle/SuvShowcase.tsx`, `content/experiences.ts`, `content/interests.ts`, `lib/planner.ts`, `lib/planner.test.ts`, `lib/geo.ts`, `lib/googleRoutes.ts`. Docs: this report.

**Modified (61)** — backend: `app.ts`, `config/env.ts`, `lib/errors.ts`, `lib/mappers.ts`, `lib/schemas.ts`, `middleware/errorHandler.ts`, `routes/admin.ts`, `routes/public.ts`, `services/email.ts`, `tests/api.test.ts`, `tests/helpers.ts`, `.env.example`. Frontend: `App.tsx`; admin `AdminApp.tsx`, `adminApi.ts`, `ui.tsx`, `pages/{BookingDetailPage, BookingsPage, DashboardPage, ToursAdminPage}.tsx`; components `booking/{BookingSummary, Stepper}.tsx`, `brand/VehicleArt.tsx`, `home/QuickBookingForm.tsx`, `layout/{FloatingContact, Footer, Header}.tsx`, `ui/{DestinationCard, SmartImage}.tsx`; `config/vehicles.ts`; content `{airports, destinations, faqs, images, services}.ts`; `hooks/SiteSettings.tsx`; lib `{api, booking, booking.test, googlePlaces, tours, tours.test, whatsapp, whatsapp.test}.ts`; pages `{About, Airport, Book, Destination, Home, ServiceDetail, Services, Tours}Page.tsx`; `seo/meta.ts`; `vercel.json`; `.env.example`. Repo: `README.md`, `docs/API.md`, `docs/DEPLOYMENT.md`, `deploy/nginx-gojerzy.conf`, `netlify.toml`, `.gitignore`.

**Removed** — none. (The family-van option and its illustration were removed from inside existing files; v1 booking payloads with `family_van` are still accepted and stored as SUV.)

### Database migrations

- **003_one_suv_platform.sql** — `bookings`: `category` (back-filled from the old service type), `duration_type`, `trip_days`, `end_date`, `destinations`, `interests`, `travel_pace`, `budget`, `accommodation`, `additional_stops`, `airport_code`, `airport_direction`, `sightseeing_after_pickup`, `experience_slug`, `route_distance_miles`, `route_duration_minutes`, `fare_estimate_cents`, `status_reason`; `customer_email` now optional; status `declined`. `booking_status_history.event_type`. New tables `vehicle_schedule` (with the `vehicle_schedule_no_overlap` exclusion constraint), `booking_itinerary_days`, `booking_itinerary_stops`, `booking_quotes`, `experiences`. `tours` gains categories, location, coordinates, official link, image alt text and JSON content; region `pennsylvania` (Philadelphia moved). Existing bookings get reservation windows; confirmed ones reserve the SUV, and any pre-existing overlaps are left unreserved with a history note for review.
- **004_seed_destinations_experiences.sql** — 23 destination rows and 9 experience rows (`ON CONFLICT DO NOTHING`).

Both run with `npm run db:migrate` / `db:migrate:prod`. The upgrade path was tested on a database containing v1 bookings; the fresh-install path runs in every API test run.

### Environment variables

- **New (backend):** `UPLOAD_DIR` (default `uploads`), `PUBLIC_API_URL` (optional).
- **Changed meaning (frontend):** `VITE_GOOGLE_MAPS_API_KEY` now also powers maps and routes — enable **Maps JavaScript API, Places API (New) and Routes API** on the key and restrict it to your domains and those three APIs.
- No secrets are compiled into the frontend; `.env` files and `backend/uploads/` are git-ignored.

### Test results

| Suite | Result |
| --- | --- |
| Backend API + unit tests (Vitest + Supertest against PostgreSQL 16) | **61 passed** (35 existing — two expectations updated for the larger seed — plus 26 new) |
| Frontend unit tests | **34 passed** (booking model, WhatsApp messages, destination/experience merging and data integrity, trip planner) |
| Type check (both workspaces), Prettier check | Pass |
| Production build | Pass — 66 prerendered pages, sitemap and robots.txt |
| Clean install from a fresh copy (`npm ci` → format → typecheck → test → build) | Pass, 0 vulnerabilities |
| Browser end-to-end (Chrome, mobile 390 px + desktop 1360 px, against the running API) | Pass — see below |

Covered by the automated tests, per the brief's testing section:

- *Local rides:* submission without email, stops, route and fare-estimate storage, validation, confirmation reference, WhatsApp message, conflict rejection.
- *Private tours:* day trips (half/full), two- and three-day trips, multi-day length validation, custom itineraries saved day by day, experiences, destination selection, v1 payload mapping.
- *Shared availability:* overlap with buffers on both sides, back-to-back boundaries, pending requests not blocking, three simultaneous confirmations (exactly one wins, one active reservation), the database constraint on its own, multi-day trips plus driver rest, half-day lengths, maintenance and personal blocks, blocks refused over confirmed bookings, cancel/decline freeing time, reservation edits checked, public busy times merged and anonymous, availability switched off still enforced.
- *General:* auth, rate limits, CORS, security headers, quotes and quote emails, pricing validation, destination/experience CRUD, uploads (real images accepted, disguised files rejected, path traversal refused).
- *End-to-end in the browser:* homepage quick ride → prefilled local ride → validation → request → reference and WhatsApp follow-up; homepage planner → 2-day coastal itinerary → edit → request; experience → wizard → review → request; airport deep link prefill; old URLs redirect; admin sign-in, category filter, accept → calendar shows the reservation → a public request for an overlapping time is refused with the busy period shown → calendar conflict check and maintenance block → quote drafted and emailed → destination and experience edits appear on the public site.

### Known limitations

- **GitHub:** no repository was connected to this session, so the changes are delivered as an updated copy of the project rather than commits. Unzip over your clone (or copy the folder), review `git diff`, commit and push. Nothing was published anywhere.
- **Photos:** new destination photos are free Unsplash images chosen because their Unsplash pages are location-tagged with the place; they could not be viewed in this environment (the image CDN was blocked here), so please look through them. Palisades Interstate Park has no photo yet (designed placeholder). Experiences use their main destination's photo until you upload one. The SUV shows an illustration until you upload a real photo.
- **Google Maps features** (routes, interactive maps, driving times) are implemented against the Maps JavaScript API Routes library but could not be exercised here without a key; every page falls back cleanly (tested) and labels rough estimates as such.
- **Planner suggestions** are rule-based (interests, distance, pace, visit lengths). There is no AI and no live route optimisation.
- **Availability windows are estimates** the owner should adjust before confirming (especially for custom itineraries and long trips). Times are New York time.
- **Quotes** are recorded and emailed; there is no online payment or e-signature. Deposits and cancellation terms are whatever you write in the quote and policies.
- **Uploads** are stored on the API server's disk. On hosts with ephemeral storage, mount a persistent volume at `UPLOAD_DIR` or use image URLs.
- **Admin-created destinations and experiences** are rendered by the app; only built-in ones get prerendered SEO HTML. Add important new ones to the content files for full SEO.
- **Opening hours, fees and travel times** are deliberately not stated anywhere; official links are provided instead.
- **Legal:** the site makes no licensing or compliance claims. Verify commercial passenger transport, insurance, driver authorization and tour-operation requirements in NJ, NY, PA and any other state before taking paid bookings.

### Deployment steps

1. Back up the database (`pg_dump`) — see `docs/DEPLOYMENT.md`.
2. Pull the new code; `npm ci && npm run build`.
3. `npm run db:migrate:prod -w backend` (runs 003 and 004).
4. Add `UPLOAD_DIR` (on persistent storage) and, for a separate API host, `PUBLIC_API_URL` to `backend/.env`; restart the API (`pm2 restart gojerzy-api`).
5. Update nginx from `deploy/nginx-gojerzy.conf` (body limits, upload route, redirects) and reload; Vercel/Netlify pick up their redirects from `vercel.json` / `netlify.toml`.
6. Enable the Routes API (and Maps JavaScript API) on the Google key, then rebuild/redeploy the website.
7. Check `/api/health`, then run the "After deploying" checks in `docs/DEPLOYMENT.md`.

### Owner configuration (in the admin)

1. **Vehicle & availability** — SUV name, seats, bags, amenities, child seats, real photo; buffer, ride/transfer/half-day/full-day lengths, multi-day end time, driver rest, max hours; whether to show busy times; service area summary, towns and starting point.
2. **Pricing** — leave blank to keep "Request Your Fare" / "Request a Custom Quote", or set rates and switch on estimates / "from" prices; inclusions and exclusions.
3. **Settings** — phone, WhatsApp, email, hours and policies (cancellation, changes, waiting time, payment, luggage, child seats).
4. **Destinations and Experiences** — review text and photos, set any prices, feature favourites, hide anything you don't offer.
5. **SUV calendar** — block maintenance and personal time.
6. Review older confirmed bookings that the migration flagged with "Upgrade check" in their history (if any).
