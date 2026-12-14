ALTER TABLE exercises ADD COLUMN level TEXT NOT NULL DEFAULT 'Intermedio';
--> statement-breakpoint
ALTER TABLE exercises ADD COLUMN source TEXT NOT NULL DEFAULT 'propio';
--> statement-breakpoint
ALTER TABLE exercises ADD COLUMN search_text TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS exercises_muscle_group_idx ON exercises (muscle_group);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS exercises_name_idx ON exercises (name);
