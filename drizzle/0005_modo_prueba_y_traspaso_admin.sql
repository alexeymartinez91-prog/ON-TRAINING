ALTER TABLE profiles ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE clients ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE consultation_requests ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE TABLE admin_transfers (id TEXT PRIMARY KEY, code_hash TEXT NOT NULL, expires_at INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
