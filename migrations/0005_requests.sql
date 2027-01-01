-- Requests and error reports from visitors (ご要望・誤りの報告), sent from /propose/request without login.
-- Reviewed on /admin/requests; "done" just archives them.
CREATE TABLE IF NOT EXISTS requests (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  category       TEXT NOT NULL DEFAULT 'request'
                 CHECK (category IN ('request', 'report', 'other')),
  body           TEXT NOT NULL,
  page_url       TEXT,                      -- 対象のページやライブ（任意の文言）
  submitter_name TEXT,
  status         TEXT NOT NULL DEFAULT 'open'
                 CHECK (status IN ('open', 'done')),
  admin_note     TEXT,
  ip_hash        TEXT,                      -- レート制限用（HMAC）。生IPは保存しない
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_requests_status ON requests (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_requests_ip ON requests (ip_hash, created_at);
