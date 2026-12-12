-- Admin sign-in: one-time email links and 30-day sessions. Only SHA-256 hashes are stored.
CREATE TABLE IF NOT EXISTS admin_login_tokens (
  token_hash TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL,   -- epoch ms
  used_at INTEGER,               -- epoch ms, set once the link is used
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS admin_sessions (
  session_hash TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
