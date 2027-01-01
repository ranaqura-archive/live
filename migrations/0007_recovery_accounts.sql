-- Accounts are no longer tied to an X login (the legacy Free plan of the X API does not allow the call that
-- fetches the signed-in account). An account is now identified by a recovery code chosen by the site and shown
-- to the visitor once; only its SHA-256 hash is stored.
--
-- SQLite cannot drop NOT NULL columns in place, and `users` is referenced by `my_records`, so both tables are
-- rebuilt. With foreign keys on, dropping `users` cascades into every table that references it, so the records
-- are first parked in a copy WITHOUT foreign keys; the new `my_records` is created only after `users` exists again.

CREATE TABLE users_new (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  code_hash     TEXT NOT NULL UNIQUE,     -- SHA-256 of the 24 base32 characters (hex); the code itself is never stored
  name          TEXT NOT NULL DEFAULT '', -- optional display name
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Accounts from the X login keep their id and records but get a code that can never be entered (no valid format).
INSERT INTO users_new (id, code_hash, name, created_at, updated_at)
  SELECT id, 'legacy:' || x_id, x_name, created_at, updated_at FROM users;

CREATE TABLE my_records_parked AS
  SELECT id, user_id, event_id, target_key, cheki, photo, updated_at FROM my_records;

DROP TABLE my_records;
DROP TABLE users;
ALTER TABLE users_new RENAME TO users;

CREATE TABLE my_records (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  event_id      INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  target_key    TEXT NOT NULL,
  cheki         INTEGER NOT NULL DEFAULT 0 CHECK (cheki BETWEEN 0 AND 999),
  photo         INTEGER NOT NULL DEFAULT 0 CHECK (photo BETWEEN 0 AND 999),
  updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (user_id, event_id, target_key)
);

INSERT INTO my_records (id, user_id, event_id, target_key, cheki, photo, updated_at)
  SELECT id, user_id, event_id, target_key, cheki, photo, updated_at FROM my_records_parked;
DROP TABLE my_records_parked;
CREATE INDEX idx_my_records_user ON my_records (user_id);

-- Account creation and restore attempts per hashed IP, only to rate limit them. Old rows are pruned as new ones arrive.
CREATE TABLE account_attempts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  ip_hash       TEXT NOT NULL,
  kind          TEXT NOT NULL CHECK (kind IN ('create', 'restore')),
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX idx_account_attempts_ip ON account_attempts (ip_hash, kind, created_at);
