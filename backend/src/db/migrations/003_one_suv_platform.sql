-- Local Rides + Private Travel & Tours on one shared SUV.
-- Additive: existing bookings, history, tours and settings are kept and back-filled.

-- ── Bookings: categories, trip details, route and fare estimate ─────────────
ALTER TABLE bookings
  ADD COLUMN category                 TEXT,
  ADD COLUMN duration_type            TEXT,
  ADD COLUMN trip_days                SMALLINT NOT NULL DEFAULT 1 CHECK (trip_days BETWEEN 1 AND 21),
  ADD COLUMN end_date                 DATE,
  ADD COLUMN destinations             TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN interests                TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN travel_pace              TEXT,
  ADD COLUMN budget                   TEXT,
  ADD COLUMN accommodation            TEXT,
  ADD COLUMN additional_stops         JSONB NOT NULL DEFAULT '[]',
  ADD COLUMN airport_code             TEXT,
  ADD COLUMN airport_direction        TEXT CHECK (airport_direction IN ('pickup', 'dropoff')),
  ADD COLUMN sightseeing_after_pickup BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN experience_slug          TEXT,
  ADD COLUMN route_distance_miles     NUMERIC(7, 1),
  ADD COLUMN route_duration_minutes   INTEGER,
  ADD COLUMN fare_estimate_cents      INTEGER,
  ADD COLUMN status_reason            TEXT;

-- Local rides only need a phone number.
ALTER TABLE bookings ALTER COLUMN customer_email DROP NOT NULL;

UPDATE bookings
SET category = CASE service_type
      WHEN 'airport' THEN 'airport_transfer'
      WHEN 'private_tour' THEN 'day_trip'
      WHEN 'hourly' THEN 'day_trip'
      ELSE 'local_ride'
    END,
    duration_type = CASE WHEN service_type IN ('private_tour', 'hourly') THEN 'full_day' END,
    destinations = CASE WHEN tour_slug IS NOT NULL THEN ARRAY[tour_slug] ELSE '{}' END;

ALTER TABLE bookings ALTER COLUMN category SET NOT NULL;
ALTER TABLE bookings ADD CONSTRAINT bookings_category_check
  CHECK (category IN ('local_ride', 'day_trip', 'multi_day', 'custom_trip', 'airport_transfer'));
CREATE INDEX bookings_category_idx ON bookings (category);

-- "Declined" = the business turned the request down (vs. "cancelled").
ALTER TABLE bookings DROP CONSTRAINT bookings_status_check;
ALTER TABLE bookings ADD CONSTRAINT bookings_status_check
  CHECK (status IN ('new', 'pending', 'confirmed', 'completed', 'cancelled', 'declined'));

-- History doubles as the communication / activity log.
ALTER TABLE booking_status_history
  ADD COLUMN event_type TEXT NOT NULL DEFAULT 'status'
  CHECK (event_type IN ('status', 'note', 'quote', 'message', 'reservation'));

-- ── One SUV: shared schedule of reservations and manual blocks ──────────────
-- Every booking gets one row per driving window (outbound, return).
-- Rows become "active" only when the booking is confirmed/completed, and
-- manual blocks (maintenance, personal time, rest) are always active.
-- The exclusion constraint makes overlapping active windows impossible,
-- even when two confirmations race each other.
CREATE TABLE vehicle_schedule (
  id            BIGSERIAL PRIMARY KEY,
  kind          TEXT NOT NULL CHECK (kind IN ('booking', 'maintenance', 'personal', 'rest', 'other')),
  booking_id    BIGINT REFERENCES bookings (id) ON DELETE CASCADE,
  label         TEXT,
  starts_at     TIMESTAMPTZ NOT NULL,
  ends_at       TIMESTAMPTZ NOT NULL,
  blocked_from  TIMESTAMPTZ NOT NULL,
  blocked_until TIMESTAMPTZ NOT NULL,
  active        BOOLEAN NOT NULL DEFAULT false,
  note          TEXT,
  created_by    INTEGER REFERENCES admin_users (id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at),
  CHECK (blocked_from <= starts_at AND blocked_until >= ends_at),
  CHECK ((kind = 'booking') = (booking_id IS NOT NULL)),
  CONSTRAINT vehicle_schedule_no_overlap
    EXCLUDE USING gist (tstzrange(blocked_from, blocked_until, '[)') WITH &&) WHERE (active)
);
CREATE INDEX vehicle_schedule_booking_idx ON vehicle_schedule (booking_id);
CREATE INDEX vehicle_schedule_range_idx ON vehicle_schedule USING gist (tstzrange(blocked_from, blocked_until, '[)'));

-- Back-fill reservations for existing bookings (estimated windows, 30-minute buffers).
-- Confirmed bookings are activated one by one; any that overlap an earlier
-- confirmed booking stay inactive and get a history note for review.
DO $$
DECLARE
  b RECORD;
  start_ts TIMESTAMPTZ;
  minutes INTEGER;
  want_active BOOLEAN;
BEGIN
  FOR b IN SELECT * FROM bookings ORDER BY id LOOP
    start_ts := (b.pickup_date + b.pickup_time) AT TIME ZONE 'America/New_York';
    minutes := CASE b.category WHEN 'day_trip' THEN 600 WHEN 'airport_transfer' THEN 120 ELSE 60 END;
    want_active := b.status IN ('confirmed', 'completed');
    BEGIN
      INSERT INTO vehicle_schedule (kind, booking_id, starts_at, ends_at, blocked_from, blocked_until, active, label)
      VALUES ('booking', b.id, start_ts, start_ts + make_interval(mins => minutes),
              start_ts - interval '30 minutes', start_ts + make_interval(mins => minutes + 30), want_active, 'Trip');
    EXCEPTION WHEN exclusion_violation THEN
      want_active := false; -- keep both legs of this booking inactive
      INSERT INTO vehicle_schedule (kind, booking_id, starts_at, ends_at, blocked_from, blocked_until, active, label)
      VALUES ('booking', b.id, start_ts, start_ts + make_interval(mins => minutes),
              start_ts - interval '30 minutes', start_ts + make_interval(mins => minutes + 30), false, 'Trip');
      INSERT INTO booking_status_history (booking_id, from_status, to_status, note, event_type)
      VALUES (b.id, b.status, b.status, 'Upgrade check: this confirmed booking overlaps another confirmed booking, so its SUV reservation was not activated. Please review.', 'reservation');
    END;
    IF b.trip_type = 'round_trip' AND b.return_date IS NOT NULL AND b.return_time IS NOT NULL THEN
      start_ts := (b.return_date + b.return_time) AT TIME ZONE 'America/New_York';
      BEGIN
        INSERT INTO vehicle_schedule (kind, booking_id, starts_at, ends_at, blocked_from, blocked_until, active, label)
        VALUES ('booking', b.id, start_ts, start_ts + make_interval(mins => minutes),
                start_ts - interval '30 minutes', start_ts + make_interval(mins => minutes + 30), want_active, 'Return');
      EXCEPTION WHEN exclusion_violation THEN
        INSERT INTO vehicle_schedule (kind, booking_id, starts_at, ends_at, blocked_from, blocked_until, active, label)
        VALUES ('booking', b.id, start_ts, start_ts + make_interval(mins => minutes),
                start_ts - interval '30 minutes', start_ts + make_interval(mins => minutes + 30), false, 'Return');
      END;
    END IF;
  END LOOP;
END $$;

-- ── Customer itineraries (from the trip planner) ───────────────────────────
CREATE TABLE booking_itinerary_days (
  id          BIGSERIAL PRIMARY KEY,
  booking_id  BIGINT NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
  day_number  SMALLINT NOT NULL CHECK (day_number BETWEEN 1 AND 21),
  travel_date DATE,
  title       TEXT,
  start_time  TIME,
  notes       TEXT,
  UNIQUE (booking_id, day_number)
);

CREATE TABLE booking_itinerary_stops (
  id                    BIGSERIAL PRIMARY KEY,
  day_id                BIGINT NOT NULL REFERENCES booking_itinerary_days (id) ON DELETE CASCADE,
  position              SMALLINT NOT NULL,
  kind                  TEXT NOT NULL CHECK (kind IN ('pickup', 'destination', 'meal', 'rest', 'custom', 'dropoff')),
  name                  TEXT NOT NULL,
  destination_slug      TEXT,
  duration_minutes      INTEGER CHECK (duration_minutes BETWEEN 0 AND 1440),
  travel_minutes_before INTEGER CHECK (travel_minutes_before BETWEEN 0 AND 1440),
  planned_time          TIME,
  notes                 TEXT
);
CREATE INDEX booking_itinerary_stops_day_idx ON booking_itinerary_stops (day_id, position);

-- ── Custom quotations ──────────────────────────────────────────────────────
CREATE TABLE booking_quotes (
  id            BIGSERIAL PRIMARY KEY,
  booking_id    BIGINT NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
  amount_cents  INTEGER NOT NULL CHECK (amount_cents >= 0),
  deposit_cents INTEGER CHECK (deposit_cents >= 0),
  inclusions    TEXT,
  exclusions    TEXT,
  notes         TEXT,
  valid_until   DATE,
  status        TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'accepted', 'declined', 'withdrawn')),
  created_by    INTEGER REFERENCES admin_users (id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  sent_at       TIMESTAMPTZ,
  responded_at  TIMESTAMPTZ
);
CREATE INDEX booking_quotes_booking_idx ON booking_quotes (booking_id, created_at DESC);

-- ── Destinations: the tours table now holds full, editable destination data ─
ALTER TABLE tours
  ADD COLUMN categories     TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN location       TEXT,
  ADD COLUMN latitude       DOUBLE PRECISION CHECK (latitude BETWEEN -90 AND 90),
  ADD COLUMN longitude      DOUBLE PRECISION CHECK (longitude BETWEEN -180 AND 180),
  ADD COLUMN official_url   TEXT,
  ADD COLUMN official_label TEXT,
  ADD COLUMN image_alt      TEXT,
  ADD COLUMN content        JSONB NOT NULL DEFAULT '{}';

ALTER TABLE tours DROP CONSTRAINT tours_region_check;
ALTER TABLE tours ADD CONSTRAINT tours_region_check
  CHECK (region IN ('new-york', 'new-jersey', 'pennsylvania', 'long-distance'));
UPDATE tours SET region = 'pennsylvania' WHERE slug = 'philadelphia' AND region = 'long-distance';

-- ── Ready-made experiences (packages) ──────────────────────────────────────
-- `data` holds a full package definition when edited in the admin; while it
-- is empty the website's built-in definition for that slug is used.
CREATE TABLE experiences (
  id                   SERIAL PRIMARY KEY,
  slug                 TEXT NOT NULL UNIQUE,
  name                 TEXT NOT NULL,
  is_active            BOOLEAN NOT NULL DEFAULT true,
  is_featured          BOOLEAN NOT NULL DEFAULT false,
  sort_order           INTEGER NOT NULL DEFAULT 0,
  starting_price_cents INTEGER CHECK (starting_price_cents >= 0),
  data                 JSONB NOT NULL DEFAULT '{}',
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);
