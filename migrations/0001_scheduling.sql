-- True North K9 scheduling tables (Cloudflare D1 / SQLite compatible).
-- Dates are local Fredericksburg (America/New_York) calendar dates "YYYY-MM-DD";
-- times are minutes after midnight local wall-clock time (e.g. 600 = 10:00 AM).

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS weekly_hours (
  weekday INTEGER PRIMARY KEY,          -- 0 = Sunday ... 6 = Saturday
  enabled INTEGER NOT NULL DEFAULT 1,
  start_min INTEGER NOT NULL DEFAULT 420,
  end_min INTEGER NOT NULL DEFAULT 1140
);

CREATE TABLE IF NOT EXISTS blocks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  all_day INTEGER NOT NULL DEFAULT 0,
  start_min INTEGER NOT NULL DEFAULT 0,
  end_min INTEGER NOT NULL DEFAULT 1440,
  note TEXT,
  is_sample INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS blocks_date ON blocks(date);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  series_id TEXT NOT NULL,              -- shared by all weeks of a course
  series_index INTEGER NOT NULL DEFAULT 1,
  series_count INTEGER NOT NULL DEFAULT 1,
  service_id TEXT NOT NULL,
  date TEXT NOT NULL,
  start_min INTEGER NOT NULL,
  end_min INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'confirmed', -- confirmed | cancelled
  client_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  dog_name TEXT,
  address TEXT,
  notes TEXT,
  token TEXT NOT NULL,                  -- secret for the client's manage link
  source TEXT NOT NULL DEFAULT 'online', -- online | manual
  reminder_sent INTEGER NOT NULL DEFAULT 0,
  is_sample INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS bookings_date ON bookings(date);
CREATE INDEX IF NOT EXISTS bookings_series ON bookings(series_id);
CREATE INDEX IF NOT EXISTS bookings_token ON bookings(token);
-- Hard guard against two confirmed bookings starting at the same moment.
CREATE UNIQUE INDEX IF NOT EXISTS bookings_no_double ON bookings(date, start_min) WHERE status = 'confirmed';

CREATE TABLE IF NOT EXISTS email_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  to_addr TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  kind TEXT NOT NULL,
  dry_run INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO settings (key, value) VALUES
  ('buffer_min', '30'),
  ('min_notice_hours', '12'),
  ('max_days_ahead', '60'),
  ('slot_step_min', '30');

INSERT OR IGNORE INTO weekly_hours (weekday, enabled, start_min, end_min) VALUES
  (0,1,420,1140),(1,1,420,1140),(2,1,420,1140),(3,1,420,1140),(4,1,420,1140),(5,1,420,1140),(6,1,420,1140);
