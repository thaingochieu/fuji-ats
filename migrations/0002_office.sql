-- Phần nội bộ: cài đặt, hợp đồng, hồ sơ thiết bị, bảo trì, thư viện ảnh, nhật ký thao tác.

-- Cài đặt dạng khóa / JSON: pricing, seller, terms, contract_template, dossier_template, items_template.
CREATE TABLE settings (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Lịch sử bảng giá để đối chiếu và khôi phục.
CREATE TABLE settings_history (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  key        TEXT NOT NULL,
  value      TEXT NOT NULL,
  updated_by TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX idx_settings_history ON settings_history (key, created_at);

CREATE TABLE contracts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  contract_no   TEXT,
  lookup_code   TEXT    NOT NULL UNIQUE,
  request_code  TEXT,
  status        TEXT    NOT NULL DEFAULT 'draft'
                CHECK (status IN ('draft', 'signed', 'production', 'installing', 'inspection', 'handed_over', 'cancelled')),
  customer      TEXT    NOT NULL DEFAULT '',
  phone         TEXT,
  site_address  TEXT,
  summary       TEXT,
  total         INTEGER NOT NULL DEFAULT 0,
  profit        INTEGER NOT NULL DEFAULT 0,
  sign_date     TEXT,
  handover_date TEXT,
  data          TEXT    NOT NULL DEFAULT '{}',
  created_by    TEXT,
  updated_by    TEXT,
  created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX idx_contracts_status ON contracts (status, updated_at);
CREATE INDEX idx_contracts_no ON contracts (contract_no);
CREATE INDEX idx_contracts_phone ON contracts (phone);

-- Hồ sơ thiết bị và biên bản nghiệm thu của một hợp đồng.
CREATE TABLE dossiers (
  contract_id INTEGER PRIMARY KEY REFERENCES contracts (id) ON DELETE CASCADE,
  data        TEXT NOT NULL DEFAULT '{}',
  updated_by  TEXT,
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE maintenance (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  contract_id INTEGER NOT NULL REFERENCES contracts (id) ON DELETE CASCADE,
  due_date    TEXT    NOT NULL,
  status      TEXT    NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'done', 'skipped')),
  technician  TEXT,
  note        TEXT,
  reminded_at TEXT,
  done_at     TEXT,
  updated_by  TEXT,
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX idx_maint_due ON maintenance (status, due_date);
CREATE INDEX idx_maint_contract ON maintenance (contract_id, due_date);

-- Ảnh thư viện (đã thu nhỏ ở trình duyệt, tối đa ~300 KB mỗi ảnh). Chỉ phục vụ sau khi đăng nhập.
CREATE TABLE library (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  cat        TEXT    NOT NULL,
  name       TEXT    NOT NULL,
  mime       TEXT    NOT NULL,
  hash       TEXT    NOT NULL UNIQUE,
  size       INTEGER NOT NULL,
  bytes      BLOB    NOT NULL,
  created_by TEXT,
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX idx_library_cat ON library (cat, name);

CREATE TABLE audit_log (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  actor      TEXT NOT NULL,
  action     TEXT NOT NULL,
  target     TEXT,
  detail     TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX idx_audit_created ON audit_log (created_at);
