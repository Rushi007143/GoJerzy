# gojerzy API reference

Base URL: `https://<your-api-host>/api` (all paths below are relative to `/api`).
All requests and responses are JSON. Times are **New York local time (ET)**; dates are `YYYY-MM-DD`, times `HH:MM` (24-hour).

## Errors

| Status | Body | When |
| --- | --- | --- |
| 400 | `{ "error": "Please check the highlighted fields.", "fieldErrors": { "email": "Enter a valid email address." } }` | Validation failed |
| 401 | `{ "error": "Sign in to continue." }` | Missing, invalid or expired admin token |
| 404 | `{ "error": "Booking not found." }` | Unknown route or id |
| 409 | `{ "error": "...", "fieldErrors": { "slug": "Already in use." } }` | Duplicate destination/experience slug |
| 409 | `{ "error": "Our SUV is already reserved around that time …", "busy": [{ "start": "2026-12-04T09:30", "end": "2026-12-04T11:30" }] }` | Booking request overlaps a confirmed booking or block (public) |
| 409 | `{ "error": "This overlaps booking GJZ-… (…)", "conflicts": [ … ] }` | Admin confirmation, reservation change or block overlaps (admin) |
| 413 | `{ "error": "Request is too large." }` | JSON body over 200 KB (uploads: over 5 MB) |
| 415 | `{ "error": "Only JPEG, PNG or WebP images can be uploaded." }` | Upload isn't a real image |
| 429 | `{ "error": "Too many booking requests from this device…" }` | Rate limit hit (see `RateLimit` headers) |
| 500 | `{ "error": "Something went wrong on our side. Please try again." }` | Unexpected error (details are logged, never returned) |

## Public endpoints

### `GET /health`

```json
{ "status": "ok", "database": "up" }
```

Returns `503` with `"database": "down"` if PostgreSQL is unreachable — useful for load balancer health checks.

### `GET /public/settings`

Contact details and policies saved in the admin. Empty values are `null` (the website then uses its build-time values).

```json
{
  "contact": { "phone": "+12015550123", "whatsapp": "12015550123", "email": "hello@gojerzy.com", "hours": null },
  "policies": { "cancellation": "Free cancellation up to 24 hours before pickup.", "changes": null, "flightDelays": null, "payment": null, "luggage": null, "childSeats": null }
}
```

### `GET /public/tours`

Visible tours, ordered by `sortOrder`.

```json
{ "tours": [ { "id": 1, "slug": "manhattan", "name": "Manhattan", "region": "new-york", "summary": null, "duration": null, "startingPriceCents": null, "priceNote": null, "imageUrl": null, "isActive": true, "isFeatured": false, "sortOrder": 10 } ] }
```

### `POST /bookings` — create a booking request

Rate limit: 10 per hour per IP. One endpoint serves every booking type.

```json
{
  "bookingType": "two_day",
  "tourSlug": "cape-may",
  "experienceSlug": "new-jersey-coastal-experience",
  "pickupAddress": "30 Hudson St, Jersey City, NJ 07302",
  "pickupDate": "2026-12-04",
  "pickupTime": "08:30",
  "adults": 2,
  "children": 1,
  "luggage": 3,
  "destinations": ["asbury-park", "point-pleasant-beach"],
  "interests": ["beach", "food"],
  "travelPace": "relaxed",
  "accommodation": "Booked in Cape May",
  "fullName": "Maria Lopez",
  "email": "",
  "phone": "(201) 555-0142",
  "notes": "Car seat for a 4-year-old",
  "company": ""
}
```

| Field | Rules |
| --- | --- |
| `bookingType` | `local_ride`, `point_to_point`, `airport_transfer`, `day_trip`, `two_day`, `three_day`, `multi_day`, `custom_itinerary` |
| `serviceType` | **v1, still accepted** instead of `bookingType`: `airport`→airport transfer; `local`, `intercity`, `family_group`, `corporate_event`→point-to-point; `private_tour`, `hourly`→day trip |
| `pickupAddress` | 3–300 characters (the starting location for trips) |
| `dropoffAddress` | Required for rides; optional for trips (defaults to "Return to starting point") |
| `additionalStops` | Up to 10 strings |
| `pickupDate` + `pickupTime` | A real date and time in the future (New York time) |
| `tripType`, `returnDate`, `returnTime` | Round trips for local/point-to-point/airport rides; return must be after pickup |
| `durationType` | `half_day` or `full_day` (day trips; default full day) |
| `tripDays` | 2–21, required for `multi_day` (two/three-day types set it automatically) |
| `airportCode`, `airportDirection` | `EWR`, `JFK`, `LGA`, `PHL`; `pickup` or `dropoff` (airport transfers only) |
| `flightNumber`, `sightseeingAfterPickup` | Optional |
| `tourSlug`, `experienceSlug`, `destinations` | Optional; trips only |
| `interests`, `travelPace`, `budget`, `accommodation` | Optional trip preferences |
| `routeDistanceMiles`, `routeDurationMinutes` | Optional Google Maps route figures from the form |
| `itinerary` | Required for `custom_itinerary`: `{ "days": [{ "dayNumber": 1, "date": "2026-12-04", "title": "…", "startTime": "09:00", "stops": [{ "kind": "destination", "name": "Liberty State Park", "destinationSlug": "liberty-state-park", "durationMinutes": 90, "travelMinutesBefore": 20, "plannedTime": "09:20" }] }] }` — up to 21 days × 20 stops |
| `adults` / `children` / `luggage` | Integers 1–50 / 0–30 / 0–40 |
| `vehiclePreference` | Optional; always stored as `suv` (`family_van` is accepted and mapped) |
| `fullName` | 2–100 characters |
| `email` | **Optional**; if given, must be valid |
| `phone` | Required; 7–15 digits |
| `notes` | Optional, up to 1,000 characters |
| `company` | Spam trap — must be empty |

**201 Created**

```json
{ "reference": "GJZ-7KQ4M2", "status": "new", "createdAt": "2026-11-27T12:34:56.000Z", "category": "multi_day" }
```

**409 Conflict** — the requested time overlaps a confirmed booking or a block (buffers included). The body lists `busy` periods (times only).

A request is **not** a confirmed booking. It's stored with status `new` and an estimated SUV reservation window that doesn't hold the SUV yet; the business is emailed (if SMTP is configured) and the customer gets an acknowledgement email if they gave an address and `SEND_CUSTOMER_ACK=true`.

### `GET /public/destinations` (alias `GET /public/tours` → `{ "tours": [...] }`)

`{ "destinations": [ { "id", "slug", "name", "region", "summary", "duration", "startingPriceCents", "imageUrl", "imageAlt", "categories", "location", "latitude", "longitude", "officialUrl", "officialLabel", "content": { "whyVisit", "description", "highlights", "activities", "nearby", "tips", "bestSeason", "recommendedDuration", "combos" }, … } ] }` — only visible destinations. Empty values mean "use the website's built-in text".

### `GET /public/experiences`

`{ "experiences": [ { "id", "slug", "name", "isFeatured", "sortOrder", "startingPriceCents", "data": null | { "summary", "description", "lengthLabel", "minDays", "maxDays", "imageUrl", "days": [ { "title", "stops": [ … ] } ], "goodToKnow" } } ] }`. `data: null` means the website's built-in version is used.

### `GET /public/availability?from=YYYY-MM-DD&to=YYYY-MM-DD`

```json
{ "timezone": "America/New_York", "published": true, "busy": [{ "start": "2026-12-04T09:30", "end": "2026-12-04T13:30" }] }
```

Busy periods of the SUV (confirmed bookings and blocks, with buffers), merged so individual bookings can't be told apart. At most 62 days per request. When the owner turns this off, `published` is `false` and `busy` is empty — requests are still checked when submitted.

### `POST /public/fare-estimate`

Request `{ "distanceMiles": 10, "durationMinutes": 25, "stops": 1, "pickupTime": "12:00" }` → `{ "available": false }` until the owner switches estimates on and sets rates, then `{ "available": true, "estimate": { "lowCents", "highCents", "basisCents", "lines": [{ "label", "cents" }] } }`.

### `GET /public/settings`

Also returns (since November 2026) `vehicle` (name, description, seats, bags, amenities, childSeats, photoUrl — `null` until set), `serviceArea` (summary, towns, startingPoint), `availability.showPublicAvailability` and `pricing` (`localEstimates`, `tours` "from" prices only when published, `inclusions`, `exclusions`).

### `POST /contact`

Rate limit: 5 per 15 minutes per IP.

```json
{ "name": "Sam Lee", "email": "sam@example.com", "phone": "", "subject": "A private tour", "message": "Do you go to Cape May in summer?", "company": "" }
```

→ `201 { "ok": true }`

## Admin endpoints

Send `Authorization: Bearer <token>` on every request except login.

### `POST /admin/auth/login`

Rate limit: 10 failed attempts per 15 minutes per IP.

```json
{ "email": "owner@gojerzy.com", "password": "…" }
```

→ `200 { "token": "eyJ…", "user": { "id": 1, "email": "owner@gojerzy.com", "name": "Owner" } }`
→ `401 { "error": "Email or password is incorrect." }`

### `GET /admin/auth/me` → `{ "user": { … } }`

### `POST /admin/auth/password`

`{ "currentPassword": "…", "newPassword": "at least 12 characters" }` → `{ "ok": true }`

### `GET /admin/stats`

```json
{ "byStatus": { "new": 3, "pending": 1, "confirmed": 5, "completed": 12, "cancelled": 1 }, "newToday": 2, "unreadMessages": 1, "upcoming": [ /* bookings in the next 7 days that are new, pending or confirmed */ ] }
```

### `GET /admin/bookings?status=&search=&page=`

`status` is one of the five statuses; `search` matches reference, name, email, phone and addresses; 25 per page, newest first.

```json
{ "bookings": [ { "id": 4, "reference": "GJZ-7KQ4M2", "status": "new", "serviceType": "airport", "pickupDate": "2026-12-04", "pickupTime": "06:30", "customerName": "Maria Lopez", "…": "…" } ], "total": 1, "page": 1, "pageSize": 25 }
```

### `GET /admin/bookings/:id`

`{ "booking": { … }, "history": [ { "id": 7, "fromStatus": "new", "toStatus": "confirmed", "note": "Fare agreed by phone", "changedBy": "owner@gojerzy.com", "createdAt": "…" } ] }`

### `PATCH /admin/bookings/:id`

Any of: `status`, `adminNotes` (internal, up to 5,000 characters; `null` clears), `note` (added to the history log).

```json
{ "status": "confirmed", "note": "Fare agreed by phone", "adminNotes": "Driver: Ali, SUV" }
```

→ same shape as `GET /admin/bookings/:id`. Every status change and note is recorded with the admin who made it.

### `GET /admin/messages?unread=true` → `{ "messages": [ … ] }`

### `PATCH /admin/messages/:id` — `{ "isRead": true }` → `{ "message": { … } }`

### Tours

- `GET /admin/tours` → `{ "tours": [ … ] }` (including hidden ones)
- `POST /admin/tours` → `201 { "tour": { … } }`
- `PUT /admin/tours/:id` → `{ "tour": { … } }`
- `DELETE /admin/tours/:id` → `{ "ok": true }`

Body for POST/PUT:

```json
{ "slug": "cape-may", "name": "Cape May", "region": "new-jersey", "summary": "Victorian seaside town", "duration": "Full day", "startingPriceCents": 45000, "priceNote": null, "imageUrl": "https://…", "isActive": true, "isFeatured": false, "sortOrder": 200 }
```

`slug` must be lowercase words joined by hyphens; `imageUrl` must start with `https://` or `/`; `startingPriceCents: null` hides the price.

### Booking management (November 2026)

- `GET /admin/bookings?status=&category=&search=&page=` — `category` is `local_ride`, `day_trip`, `multi_day`, `custom_trip` or `airport_transfer`. Status adds `declined`.
- `GET /admin/bookings/:id` → `{ booking, history, quotes, reservations, itinerary }`. `history[].eventType` is `status`, `note`, `quote`, `message` or `reservation`.
- `PATCH /admin/bookings/:id` — `{ "status": "confirmed", "note": "…", "reason": "…", "notifyCustomer": true, "adminNotes": "…" }`. Moving to `confirmed`/`completed` reserves the SUV: it takes a transaction-level lock, checks every active reservation and block (buffers included) and returns **409** with `conflicts` on overlap. Moving away frees the time. With `notifyCustomer` (and an email on file) the customer is emailed on confirm/decline/cancel; the response includes `emailed`.
- `PUT /admin/bookings/:id/reservations` — `{ "windows": [{ "label": "Trip", "startsAt": "2026-12-04T09:00", "endsAt": "2026-12-04T19:00" }] }`. Checked against other reservations when the booking holds the SUV.
- `POST /admin/bookings/:id/quotes` — `{ "amountCents", "depositCents", "inclusions", "exclusions", "notes", "validUntil" }` (draft).
- `PATCH /admin/quotes/:id` — `{ "status": "sent" | "accepted" | "declined" | "withdrawn", "sendEmail": true }`.

### Shared SUV calendar

- `GET /admin/schedule?from=&to=` (≤ 3 months) → `{ entries: [{ id, kind, label, active, note, bookingId, reference, status, category, customerName, startsAt, endsAt, blockedFrom, blockedUntil }] }` — includes open requests (`active: false`).
- `GET /admin/schedule/check?startsAt=&endsAt=[&withBuffer=false][&excludeBookingId=]` → `{ conflicts }`.
- `POST /admin/schedule/blocks` — `{ "kind": "maintenance" | "personal" | "rest" | "other", "startsAt", "endsAt", "note" }` → 201 `{ id }`, or 409 if it overlaps a confirmed booking.
- `DELETE /admin/schedule/blocks/:id`.

### Destinations, experiences, pricing, vehicle, uploads

- `GET/POST/PUT/DELETE /admin/destinations[/:id]` (same as `/admin/tours`, which is kept for compatibility) — adds `categories`, `location`, `latitude`, `longitude`, `officialUrl`, `officialLabel`, `imageAlt`, `content` (all optional).
- `GET/POST/PUT/DELETE /admin/experiences[/:id]` — `{ slug, name, isActive, isFeatured, sortOrder, startingPriceCents, data }`; `data: null` resets to the website version.
- `GET/PUT /admin/operations` — vehicle, calendar rules (`bufferMinutes`, `localRideMinutes`, `airportTransferMinutes`, `extraStopMinutes`, `halfDayHours`, `fullDayHours`, `multiDayEndTime`, `restAfterMultiDayHours`, `maxHoursPerDay`, `showPublicAvailability`) and service area.
- `GET/PUT /admin/pricing` — local rates, trip "from" prices (`showPrices`), inclusions, exclusions. Every amount is `null` until set.
- `POST /admin/uploads` — send the image as the raw body with `Content-Type: image/jpeg|png|webp` (≤ 5 MB) → 201 `{ "url": "https://…/api/uploads/<random>.jpg" }`. Files are checked by signature and served from `/api/uploads/` with long caching.

### Settings

- `GET /admin/settings`
- `PUT /admin/settings`

```json
{
  "contact": { "phone": "+12015550123", "whatsapp": "12015550123", "email": "hello@gojerzy.com", "hours": "Open 24 hours" },
  "policies": { "cancellation": "", "changes": "", "flightDelays": "", "payment": "", "luggage": "", "childSeats": "" }
}
```

Empty strings mean "not set". WhatsApp numbers are stored as digits only.
