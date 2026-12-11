-- MQuest Service Support – database schema (PostgreSQL / Neon)
-- Safe to run more than once.

CREATE TABLE IF NOT EXISTS customers (
  id              SERIAL PRIMARY KEY,
  name            TEXT NOT NULL UNIQUE,
  address         TEXT NOT NULL DEFAULT '',
  unit_no         TEXT NOT NULL DEFAULT '',
  postal_code     TEXT NOT NULL DEFAULT '',
  site            TEXT NOT NULL DEFAULT '',
  department      TEXT NOT NULL DEFAULT '',
  contact_person  TEXT NOT NULL DEFAULT '',
  contact_phone   TEXT NOT NULL DEFAULT '',
  contract_type   TEXT NOT NULL DEFAULT 'Warranty',
  response_hours  INTEGER NOT NULL DEFAULT 4,
  active          BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One row per customer email: the "template" a returning customer re-uses.
-- Updated every time that email submits a service call.
CREATE TABLE IF NOT EXISTS customer_profiles (
  email           TEXT PRIMARY KEY,
  customer_id     INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  org_name        TEXT NOT NULL DEFAULT '',
  address         TEXT NOT NULL DEFAULT '',
  site            TEXT NOT NULL DEFAULT '',
  department      TEXT NOT NULL DEFAULT '',
  contact_person  TEXT NOT NULL DEFAULT '',
  contact_phone   TEXT NOT NULL DEFAULT '',
  contact_method  TEXT NOT NULL DEFAULT 'Phone',
  last_system     TEXT NOT NULL DEFAULT '',
  last_equipment  TEXT NOT NULL DEFAULT '',
  last_location   TEXT NOT NULL DEFAULT '',
  submissions     INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS csr_counters (
  period   TEXT PRIMARY KEY,           -- e.g. 202612
  last_no  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS service_calls (
  id                  SERIAL PRIMARY KEY,
  csr_no              TEXT NOT NULL UNIQUE,
  email               TEXT NOT NULL,
  signed_in_google    BOOLEAN NOT NULL DEFAULT FALSE,
  customer_id         INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  org_name            TEXT NOT NULL,
  address             TEXT NOT NULL DEFAULT '',
  site                TEXT NOT NULL DEFAULT '',
  department          TEXT NOT NULL DEFAULT '',
  contact_person      TEXT NOT NULL,
  contact_phone       TEXT NOT NULL,
  contact_method      TEXT NOT NULL DEFAULT 'Phone',
  service_type        TEXT NOT NULL,
  system              TEXT NOT NULL,
  equipment           TEXT NOT NULL DEFAULT '',
  fault               TEXT NOT NULL DEFAULT '',
  description         TEXT NOT NULL DEFAULT '',
  problem_started     TEXT NOT NULL DEFAULT '',
  equipment_location  TEXT NOT NULL DEFAULT '',
  system_down         BOOLEAN NOT NULL DEFAULT FALSE,
  install_date        TEXT NOT NULL DEFAULT '',
  install_details     TEXT NOT NULL DEFAULT '',
  feature_request     TEXT NOT NULL DEFAULT '',
  feature_reason      TEXT NOT NULL DEFAULT '',
  urgency             TEXT NOT NULL DEFAULT 'Normal',
  remarks             TEXT NOT NULL DEFAULT '',
  status              TEXT NOT NULL DEFAULT 'New',
  assigned_engineer   TEXT NOT NULL DEFAULT '',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS service_calls_email_idx   ON service_calls (lower(email));
CREATE INDEX IF NOT EXISTS service_calls_created_idx ON service_calls (created_at DESC);
CREATE INDEX IF NOT EXISTS service_calls_status_idx  ON service_calls (status);

CREATE TABLE IF NOT EXISTS service_reports (
  id                SERIAL PRIMARY KEY,
  service_call_id   INTEGER NOT NULL UNIQUE REFERENCES service_calls(id) ON DELETE CASCADE,
  engineer          TEXT NOT NULL DEFAULT '',
  date_start        TEXT NOT NULL DEFAULT '',
  time_start        TEXT NOT NULL DEFAULT '',
  date_end          TEXT NOT NULL DEFAULT '',
  time_end          TEXT NOT NULL DEFAULT '',
  system            TEXT NOT NULL DEFAULT '',
  faults            TEXT[] NOT NULL DEFAULT '{}',
  actions           TEXT[] NOT NULL DEFAULT '{}',
  equipment_type    TEXT NOT NULL DEFAULT '',
  model             TEXT NOT NULL DEFAULT '',
  serial_no         TEXT NOT NULL DEFAULT '',
  install_location  TEXT NOT NULL DEFAULT '',
  parts             JSONB NOT NULL DEFAULT '[]',
  outcome           TEXT NOT NULL DEFAULT 'Completed',
  chargeable        BOOLEAN NOT NULL DEFAULT FALSE,
  staff_remarks     TEXT NOT NULL DEFAULT '',
  rating            INTEGER CHECK (rating BETWEEN 1 AND 5),
  customer_remarks  TEXT NOT NULL DEFAULT '',
  signature_png     TEXT NOT NULL DEFAULT '',
  submitted_by      TEXT NOT NULL DEFAULT '',
  is_draft          BOOLEAN NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Simple fixed-window rate limiter (works across serverless instances).
CREATE TABLE IF NOT EXISTS rate_limits (
  key           TEXT PRIMARY KEY,
  window_start  TIMESTAMPTZ NOT NULL,
  hits          INTEGER NOT NULL
);

-- Who did what in the staff area.
CREATE TABLE IF NOT EXISTS audit_log (
  id      BIGSERIAL PRIMARY KEY,
  at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  actor   TEXT NOT NULL,
  action  TEXT NOT NULL,
  target  TEXT NOT NULL DEFAULT '',
  detail  TEXT NOT NULL DEFAULT ''
);

-- Staff who sign in with email + password. Passwords are stored only as
-- salted scrypt hashes – never in plain text. Add people with: npm run staff:add
CREATE TABLE IF NOT EXISTS staff_users (
  email          TEXT PRIMARY KEY,
  name           TEXT NOT NULL DEFAULT '',
  password_hash  TEXT NOT NULL,
  active         BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at  TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Notification results for each service call (CSR email to the customer, WhatsApp group alert).
-- status: '' = not tried, 'sent', 'skipped' (not configured) or 'failed: <reason>'
ALTER TABLE service_calls ADD COLUMN IF NOT EXISTS email_status     TEXT NOT NULL DEFAULT '';
ALTER TABLE service_calls ADD COLUMN IF NOT EXISTS email_sent_at    TIMESTAMPTZ;
ALTER TABLE service_calls ADD COLUMN IF NOT EXISTS whatsapp_status  TEXT NOT NULL DEFAULT '';
ALTER TABLE service_calls ADD COLUMN IF NOT EXISTS whatsapp_sent_at TIMESTAMPTZ;
