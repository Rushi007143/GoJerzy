# gojerzy API reference

Base URL: `https://<your-api-host>/api` (all paths below are relative to `/api`).
All requests and responses are JSON. Times are **New York local time (ET)**; dates are `YYYY-MM-DD`, times `HH:MM` (24-hour).

## Errors

| Status | Body | When |
| --- | --- | --- |
| 400 | `{ "error": "Please check the highlighted fields.", "fieldErrors": { "email": "Enter a valid email address." } }` | Validation failed |
| 401 | `{ "error": "Sign in to continue." }` | Missing, invalid or expired admin token |
| 404 | `{ "error": "Booking not found." }` | Unknown route or id |
| 409 | `{ "error": "...", "fieldErrors": { "slug": "Already in use." } }` | Duplicate tour slug |
| 413 | `{ "error": "Request is too large." }` | Body over 20 KB |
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

Rate limit: 10 per hour per IP.

```json
{
  "serviceType": "airport",
  "tourSlug": null,
  "tripType": "round_trip",
  "pickupAddress": "30 Hudson St, Jersey City, NJ 07302",
  "pickupPlaceId": "ChIJ…",
  "dropoffAddress": "Newark Liberty International Airport (EWR)",
  "dropoffPlaceId": null,
  "pickupDate": "2026-12-04",
  "pickupTime": "06:30",
  "returnDate": "2026-12-11",
  "returnTime": "18:45",
  "flightNumber": "UA 1234",
  "adults": 2,
  "children": 1,
  "luggage": 3,
  "vehiclePreference": "family_van",
  "fullName": "Maria Lopez",
  "email": "maria@example.com",
  "phone": "(201) 555-0142",
  "notes": "Car seat for a 4-year-old",
  "company": ""
}
```

| Field | Rules |
| --- | --- |
| `serviceType` | `airport`, `local`, `intercity`, `family_group`, `private_tour`, `hourly`, `corporate_event` |
| `tourSlug` | Optional; only with `private_tour` |
| `tripType` | `one_way` or `round_trip` (return date and time required, and after the pickup) |
| `pickupAddress`, `dropoffAddress` | 3–300 characters |
| `pickupDate` + `pickupTime` | A real date, in the future (New York time) |
| `flightNumber` | Optional, 2–10 letters/digits/spaces |
| `adults` / `children` / `luggage` | Integers 1–50 / 0–30 / 0–40 |
| `vehiclePreference` | `suv`, `family_van`, `no_preference` |
| `fullName` | 2–100 characters |
| `email`, `phone` | Valid email; phone with 7–15 digits |
| `notes` | Optional, up to 1,000 characters |
| `company` | Spam trap — must be empty |

**201 Created**

```json
{ "reference": "GJZ-7KQ4M2", "status": "new", "createdAt": "2026-11-27T12:34:56.000Z" }
```

A request is **not** a confirmed ride. It's stored with status `new`, the business is emailed (if SMTP is configured) and the customer gets an acknowledgement email (if `SEND_CUSTOMER_ACK=true`).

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
