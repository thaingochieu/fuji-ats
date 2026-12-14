-- Yêu cầu gửi từ website: báo giá, liên hệ, phản hồi.
CREATE TABLE requests (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  code            TEXT    NOT NULL UNIQUE,
  type            TEXT    NOT NULL CHECK (type IN ('quote', 'contact', 'feedback')),
  status          TEXT    NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'quoted', 'closed', 'spam')),
  name            TEXT    NOT NULL,
  phone           TEXT,
  email           TEXT,
  payload         TEXT    NOT NULL DEFAULT '{}',
  rating          INTEGER CHECK (rating BETWEEN 1 AND 5),
  publish_consent INTEGER NOT NULL DEFAULT 0,
  published       INTEGER NOT NULL DEFAULT 0,
  consent_at      TEXT    NOT NULL,
  ip_hash         TEXT,
  created_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX idx_requests_type_status_created ON requests (type, status, created_at);
CREATE INDEX idx_requests_published ON requests (published, created_at) WHERE published = 1;

-- Lịch sử xử lý của nhân viên.
CREATE TABLE request_notes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id  INTEGER NOT NULL REFERENCES requests (id) ON DELETE CASCADE,
  author      TEXT    NOT NULL,
  note        TEXT,
  status_from TEXT,
  status_to   TEXT,
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX idx_notes_request ON request_notes (request_id, created_at);
