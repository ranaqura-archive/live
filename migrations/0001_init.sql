-- ラナキュラ LIVE ARCHIVE — initial schema
-- Apply with: npm run db:migrate   (local)  /  npm run db:migrate:remote   (production)
--
-- Event ─┬─ Appearance (出演: date, 持ち時間, SE) ── Setlist item
--         └─ Venue
-- One event usually has one appearance, but festivals can have several
-- (multiple days, or two stages on the same day). Setlists and proposals
-- always belong to one appearance.

-- 会場
CREATE TABLE IF NOT EXISTS venues (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  kana        TEXT,
  prefecture  TEXT,
  city        TEXT,
  address     TEXT,
  capacity    INTEGER,
  url         TEXT,
  note        TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_venues_name ON venues (name);

-- イベント。event_date は最初の出演日（一覧・並び順用。出演の日付と同期される）
CREATE TABLE IF NOT EXISTS events (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  title         TEXT NOT NULL,
  event_type    TEXT NOT NULL DEFAULT 'other'
                CHECK (event_type IN ('one_man', 'fes', 'tour', 'joint', 'other')),
  event_date    TEXT NOT NULL,                -- YYYY-MM-DD
  open_time     TEXT,                         -- HH:MM
  start_time    TEXT,                         -- HH:MM
  venue_id      INTEGER NOT NULL REFERENCES venues (id),
  ticket_price  TEXT,
  official_url  TEXT,
  note          TEXT,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_events_date ON events (event_date DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_events_venue ON events (venue_id, event_date DESC);

-- 出演（ステージ）。1イベントにつき通常1行。複数ステージの場合は position 順
CREATE TABLE IF NOT EXISTS appearances (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id      INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  position      INTEGER NOT NULL DEFAULT 0,
  label         TEXT,                         -- "DAY1" / "1回目" など（1つだけなら NULL）
  event_date    TEXT NOT NULL,                -- YYYY-MM-DD
  stage_start   TEXT,                         -- HH:MM  持ち時間（開始）
  stage_end     TEXT,                         -- HH:MM  持ち時間（終了）
  stage_minutes INTEGER,                      -- 時刻が不明な場合の持ち時間（分）
  uses_se       INTEGER,                      -- 1 / 0 / NULL
  note          TEXT,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (event_id, position)
);
CREATE INDEX IF NOT EXISTS idx_appearances_event ON appearances (event_id, position);
CREATE INDEX IF NOT EXISTS idx_appearances_date ON appearances (event_date DESC);

-- 採用済みセットリスト（1出演につき1つ）
CREATE TABLE IF NOT EXISTS setlist_items (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  appearance_id INTEGER NOT NULL REFERENCES appearances (id) ON DELETE CASCADE,
  position      INTEGER NOT NULL,             -- 0始まりの行番号
  title         TEXT NOT NULL,
  section       TEXT NOT NULL DEFAULT 'main'
                CHECK (section IN ('main', 'mc', 'encore', 'double_encore')),
  note          TEXT,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (appearance_id, position)
);
CREATE INDEX IF NOT EXISTS idx_setlist_appearance ON setlist_items (appearance_id, position);

-- セットリスト申請（匿名で INSERT 可、status の変更は管理者のみ）
CREATE TABLE IF NOT EXISTS setlist_proposals (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  appearance_id  INTEGER NOT NULL REFERENCES appearances (id) ON DELETE CASCADE,
  event_id       INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  submitter_name TEXT,
  source_url     TEXT,
  comment        TEXT,
  items_json     TEXT NOT NULL,               -- JSON [{title, section, note}]
  status         TEXT NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewer_note  TEXT,
  reviewed_at    TEXT,
  reviewed_by    TEXT,
  ip_hash        TEXT,                        -- レート制限用（HMAC）。生IPは保存しない
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_proposals_status ON setlist_proposals (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_proposals_event ON setlist_proposals (event_id);
CREATE INDEX IF NOT EXISTS idx_proposals_ip ON setlist_proposals (ip_hash, created_at);

-- 曲名マスタ（採用・取込時に自動登録。オートコンプリート用）
CREATE TABLE IF NOT EXISTS songs (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  title      TEXT NOT NULL UNIQUE,
  note       TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
