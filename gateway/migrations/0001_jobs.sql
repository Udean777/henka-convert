PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  contract_version INTEGER NOT NULL CHECK (contract_version = 1),
  tool TEXT NOT NULL CHECK (tool IN ('compress-pdf', 'protect-pdf', 'pipeline-probe')),
  state TEXT NOT NULL CHECK (state IN ('created', 'uploading', 'uploaded', 'queued', 'processing', 'completed', 'failed', 'deleted', 'cleanup_pending')),
  filename TEXT NOT NULL,
  input_mime TEXT NOT NULL,
  input_size INTEGER,
  input_key TEXT NOT NULL UNIQUE,
  output_key TEXT UNIQUE,
  output_name TEXT,
  output_size INTEGER,
  options_json TEXT NOT NULL DEFAULT '{}',
  idempotency_hash TEXT NOT NULL UNIQUE,
  upload_token_hash TEXT NOT NULL,
  access_token_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  estimated_compute_seconds INTEGER NOT NULL,
  estimated_egress_bytes INTEGER NOT NULL,
  actual_compute_seconds INTEGER NOT NULL DEFAULT 0,
  actual_egress_bytes INTEGER NOT NULL DEFAULT 0,
  error_code TEXT
);

CREATE INDEX IF NOT EXISTS jobs_expiry_idx ON jobs(state, expires_at);
CREATE INDEX IF NOT EXISTS jobs_queue_recovery_idx ON jobs(state, updated_at);

CREATE TABLE IF NOT EXISTS admission_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

INSERT OR IGNORE INTO admission_settings(key, value, updated_at)
VALUES ('admissions_enabled', 'true', unixepoch());
