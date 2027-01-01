-- Anonymous proposals of event information (events not registered yet, or details of them), reviewed by the
-- admin like setlist proposals. stages_json holds the appearances in order:
--   [{ "label", "date", "start", "end", "minutes", "usesSe", "note" }]
-- Approving a proposal creates the venue when its name is unknown, then the event with one appearance per
-- stage; created_event_id then points at that event.
CREATE TABLE IF NOT EXISTS event_proposals (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  title            TEXT NOT NULL,
  event_type       TEXT NOT NULL CHECK (event_type IN ('one_man', 'joint', 'other')),
  venue_name       TEXT NOT NULL,
  venue_prefecture TEXT,
  venue_city       TEXT,
  official_url     TEXT,
  note             TEXT,
  stages_json      TEXT NOT NULL,
  submitter_name   TEXT,
  source_url       TEXT,
  comment          TEXT,
  status           TEXT NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewer_note    TEXT,
  reviewed_at      TEXT,
  reviewed_by      TEXT,
  ip_hash          TEXT,                        -- レート制限用（HMAC）。生IPは保存しない
  created_event_id INTEGER REFERENCES events (id) ON DELETE SET NULL,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_event_proposals_status ON event_proposals (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_event_proposals_ip ON event_proposals (ip_hash, created_at);
