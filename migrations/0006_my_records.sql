-- Visitor accounts (Login with X) and their private records: how many cheki / photos they took at each event.
-- Everything here belongs to one visitor and is shown to nobody else; deleting the user deletes the records.
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  x_id          TEXT NOT NULL UNIQUE,     -- X user id (never changes, unlike the @handle)
  x_username    TEXT NOT NULL,            -- @handle
  x_name        TEXT NOT NULL,            -- display name
  x_image_url   TEXT,                     -- profile image
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- One row per (user, event, target) that has at least one cheki or photo. target_key is a member name
-- or '囲み' (lib/members.ts RECORD_TARGET_KEYS); deliberately no CHECK so a target can be added later.
CREATE TABLE IF NOT EXISTS my_records (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  event_id      INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  target_key    TEXT NOT NULL,
  cheki         INTEGER NOT NULL DEFAULT 0 CHECK (cheki BETWEEN 0 AND 999),
  photo         INTEGER NOT NULL DEFAULT 0 CHECK (photo BETWEEN 0 AND 999),
  updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (user_id, event_id, target_key)
);
CREATE INDEX IF NOT EXISTS idx_my_records_user ON my_records (user_id);
