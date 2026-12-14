ALTER TABLE services ADD COLUMN price_eur REAL NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE services ADD COLUMN duration_months INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE clients ADD COLUMN end_date TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE clients ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'pendiente';
--> statement-breakpoint
ALTER TABLE clients ADD COLUMN payment_method TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE consultation_requests ADD COLUMN health TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE plan_items ADD COLUMN rir TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE nutrition_plans ADD COLUMN calories INTEGER;
--> statement-breakpoint
ALTER TABLE nutrition_plans ADD COLUMN protein_g INTEGER;
--> statement-breakpoint
ALTER TABLE nutrition_plans ADD COLUMN carbs_g INTEGER;
--> statement-breakpoint
ALTER TABLE nutrition_plans ADD COLUMN fat_g INTEGER;
--> statement-breakpoint
ALTER TABLE progress_records ADD COLUMN chest_cm REAL;
--> statement-breakpoint
ALTER TABLE progress_records ADD COLUMN arm_cm REAL;
--> statement-breakpoint
ALTER TABLE progress_records ADD COLUMN thigh_cm REAL;
--> statement-breakpoint
ALTER TABLE progress_records ADD COLUMN photo_blob_key TEXT;
--> statement-breakpoint
ALTER TABLE check_ins ADD COLUMN photo_blob_key TEXT;
--> statement-breakpoint
CREATE TABLE payments (id TEXT PRIMARY KEY, client_id TEXT NOT NULL, amount_eur REAL NOT NULL, method TEXT NOT NULL DEFAULT 'transferencia', paid_date TEXT NOT NULL DEFAULT '', period_start TEXT NOT NULL DEFAULT '', period_end TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE messages (id TEXT PRIMARY KEY, client_id TEXT NOT NULL, sender TEXT NOT NULL, body TEXT NOT NULL, read_at INTEGER, created_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE nutrition_logs (id TEXT PRIMARY KEY, client_id TEXT NOT NULL, date TEXT NOT NULL, compliance INTEGER NOT NULL DEFAULT 3, notes TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE exercise_logs (id TEXT PRIMARY KEY, client_id TEXT NOT NULL, exercise_name TEXT NOT NULL, date TEXT NOT NULL, weight_kg REAL, reps INTEGER, rpe REAL, notes TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE plan_templates (id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', items_json TEXT NOT NULL DEFAULT '[]', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
