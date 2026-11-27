-- gojerzy initial schema

CREATE TABLE admin_users (
  id            SERIAL PRIMARY KEY,
  email         TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  name          TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX admin_users_email_lower_idx ON admin_users (lower(email));

CREATE TABLE bookings (
  id                 BIGSERIAL PRIMARY KEY,
  reference          TEXT NOT NULL UNIQUE,
  status             TEXT NOT NULL DEFAULT 'new'
                     CHECK (status IN ('new', 'pending', 'confirmed', 'completed', 'cancelled')),
  service_type       TEXT NOT NULL,
  tour_slug          TEXT,
  trip_type          TEXT NOT NULL CHECK (trip_type IN ('one_way', 'round_trip')),
  pickup_address     TEXT NOT NULL,
  pickup_place_id    TEXT,
  dropoff_address    TEXT NOT NULL,
  dropoff_place_id   TEXT,
  pickup_date        DATE NOT NULL,
  pickup_time        TIME NOT NULL,
  return_date        DATE,
  return_time        TIME,
  flight_number      TEXT,
  adults             SMALLINT NOT NULL CHECK (adults BETWEEN 1 AND 50),
  children           SMALLINT NOT NULL DEFAULT 0 CHECK (children BETWEEN 0 AND 30),
  luggage            SMALLINT NOT NULL DEFAULT 0 CHECK (luggage BETWEEN 0 AND 40),
  vehicle_preference TEXT NOT NULL,
  customer_name      TEXT NOT NULL,
  customer_email     TEXT NOT NULL,
  customer_phone     TEXT NOT NULL,
  notes              TEXT,
  admin_notes        TEXT,
  source             TEXT NOT NULL DEFAULT 'website',
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (trip_type = 'one_way' OR (return_date IS NOT NULL AND return_time IS NOT NULL))
);
CREATE INDEX bookings_status_idx ON bookings (status);
CREATE INDEX bookings_pickup_idx ON bookings (pickup_date, pickup_time);
CREATE INDEX bookings_created_idx ON bookings (created_at DESC);

CREATE TABLE booking_status_history (
  id          BIGSERIAL PRIMARY KEY,
  booking_id  BIGINT NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
  from_status TEXT,
  to_status   TEXT NOT NULL,
  note        TEXT,
  changed_by  INTEGER REFERENCES admin_users (id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX booking_status_history_booking_idx ON booking_status_history (booking_id, created_at);

CREATE TABLE contact_messages (
  id         BIGSERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,
  phone      TEXT,
  subject    TEXT NOT NULL,
  message    TEXT NOT NULL,
  is_read    BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX contact_messages_created_idx ON contact_messages (created_at DESC);

CREATE TABLE tours (
  id                   SERIAL PRIMARY KEY,
  slug                 TEXT NOT NULL UNIQUE,
  name                 TEXT NOT NULL,
  region               TEXT NOT NULL CHECK (region IN ('new-york', 'new-jersey', 'long-distance')),
  summary              TEXT,
  duration             TEXT,
  starting_price_cents INTEGER CHECK (starting_price_cents >= 0),
  price_note           TEXT,
  image_url            TEXT,
  is_active            BOOLEAN NOT NULL DEFAULT true,
  is_featured          BOOLEAN NOT NULL DEFAULT false,
  sort_order           INTEGER NOT NULL DEFAULT 0,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE settings (
  key        TEXT PRIMARY KEY,
  value      JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by INTEGER REFERENCES admin_users (id) ON DELETE SET NULL
);
