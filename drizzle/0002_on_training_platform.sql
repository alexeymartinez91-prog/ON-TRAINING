DROP TABLE IF EXISTS entries;
--> statement-breakpoint
DROP TABLE IF EXISTS entry_details;
--> statement-breakpoint
CREATE TABLE profiles (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, password_salt TEXT NOT NULL, role TEXT NOT NULL, full_name TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', active INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE sessions (id TEXT PRIMARY KEY, profile_id TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE, expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX idx_sessions_profile ON sessions(profile_id);
--> statement-breakpoint
CREATE TABLE services (id TEXT PRIMARY KEY, name TEXT NOT NULL, tagline TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '', includes TEXT NOT NULL DEFAULT '', price_label TEXT NOT NULL DEFAULT '', active INTEGER NOT NULL DEFAULT 1, sort_order INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE consultation_requests (id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, full_name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', age INTEGER, goal TEXT NOT NULL DEFAULT '', experience TEXT NOT NULL DEFAULT '', availability TEXT NOT NULL DEFAULT '', place TEXT NOT NULL DEFAULT '', service_id TEXT, service_name TEXT NOT NULL DEFAULT '', extra TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'nueva', admin_notes TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX idx_requests_status ON consultation_requests(status, created_at);
--> statement-breakpoint
CREATE TABLE clients (id TEXT PRIMARY KEY, profile_id TEXT, full_name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', goal TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'activo', service_id TEXT, start_date TEXT NOT NULL DEFAULT '', next_check_in TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '', module_training INTEGER NOT NULL DEFAULT 1, module_nutrition INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX idx_clients_profile ON clients(profile_id);
--> statement-breakpoint
CREATE TABLE exercises (id TEXT PRIMARY KEY, name TEXT NOT NULL, muscle_group TEXT NOT NULL DEFAULT '', equipment TEXT NOT NULL DEFAULT '', default_sets TEXT NOT NULL DEFAULT '3', default_reps TEXT NOT NULL DEFAULT '8-12', rest_seconds INTEGER NOT NULL DEFAULT 90, instructions TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE training_plans (id TEXT PRIMARY KEY, client_id TEXT NOT NULL, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', active INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX idx_plans_client ON training_plans(client_id);
--> statement-breakpoint
CREATE TABLE plan_items (id TEXT PRIMARY KEY, plan_id TEXT NOT NULL, exercise_id TEXT, exercise_name TEXT NOT NULL, day_label TEXT NOT NULL DEFAULT 'Día 1', sets TEXT NOT NULL DEFAULT '3', reps TEXT NOT NULL DEFAULT '8-12', rest_seconds INTEGER NOT NULL DEFAULT 90, notes TEXT NOT NULL DEFAULT '', sort_order INTEGER NOT NULL DEFAULT 0);
--> statement-breakpoint
CREATE INDEX idx_items_plan ON plan_items(plan_id, sort_order);
--> statement-breakpoint
CREATE TABLE workout_sessions (id TEXT PRIMARY KEY, client_id TEXT NOT NULL, plan_id TEXT, title TEXT NOT NULL, date TEXT NOT NULL, duration_min INTEGER, notes TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX idx_sessions_client ON workout_sessions(client_id, date);
--> statement-breakpoint
CREATE TABLE nutrition_plans (id TEXT PRIMARY KEY, client_id TEXT NOT NULL, title TEXT NOT NULL, guidelines TEXT NOT NULL DEFAULT '', meals TEXT NOT NULL DEFAULT '', active INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE progress_records (id TEXT PRIMARY KEY, client_id TEXT NOT NULL, date TEXT NOT NULL, weight_kg REAL, waist_cm REAL, notes TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX idx_progress_client ON progress_records(client_id, date);
--> statement-breakpoint
CREATE TABLE check_ins (id TEXT PRIMARY KEY, client_id TEXT NOT NULL, scheduled_date TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'pendiente', client_notes TEXT NOT NULL DEFAULT '', coach_feedback TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX idx_checkins_client ON check_ins(client_id, scheduled_date);
--> statement-breakpoint
CREATE TABLE testimonials (id TEXT PRIMARY KEY, author TEXT NOT NULL, role_label TEXT NOT NULL DEFAULT '', text TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'borrador', sort_order INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE notifications (id TEXT PRIMARY KEY, audience TEXT NOT NULL, client_id TEXT, title TEXT NOT NULL, body TEXT NOT NULL DEFAULT '', read_at INTEGER, created_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX idx_notif_audience ON notifications(audience, client_id, created_at);
--> statement-breakpoint
CREATE TABLE site_content (key TEXT PRIMARY KEY, value TEXT NOT NULL DEFAULT '', updated_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE password_resets (id TEXT PRIMARY KEY, profile_id TEXT NOT NULL, code_hash TEXT NOT NULL, expires_at INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
