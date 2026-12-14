import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

const ts = (name: string) =>
  integer(name, { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date());

export const profiles = sqliteTable("profiles", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  passwordSalt: text("password_salt").notNull(),
  role: text("role", { enum: ["admin", "client"] }).notNull(),
  fullName: text("full_name").notNull(),
  phone: text("phone").notNull().default(""),
  active: integer("active").notNull().default(1),
  isTest: integer("is_test").notNull().default(0),
  createdAt: ts("created_at"),
  updatedAt: ts("updated_at"),
});

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(),
  profileId: text("profile_id").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  createdAt: ts("created_at"),
});

export const services = sqliteTable("services", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  tagline: text("tagline").notNull().default(""),
  description: text("description").notNull().default(""),
  includes: text("includes").notNull().default(""),
  priceLabel: text("price_label").notNull().default(""),
  priceEur: real("price_eur").notNull().default(0),
  durationMonths: integer("duration_months").notNull().default(0),
  active: integer("active").notNull().default(1),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: ts("created_at"),
  updatedAt: ts("updated_at"),
});

export const consultationRequests = sqliteTable("consultation_requests", {
  id: text("id").primaryKey(),
  code: text("code").notNull().unique(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull().default(""),
  age: integer("age"),
  goal: text("goal").notNull().default(""),
  experience: text("experience").notNull().default(""),
  availability: text("availability").notNull().default(""),
  place: text("place").notNull().default(""),
  serviceId: text("service_id"),
  serviceName: text("service_name").notNull().default(""),
  extra: text("extra").notNull().default(""),
  health: text("health").notNull().default(""),
  status: text("status", {
    enum: ["nueva", "contactada", "en_revision", "aceptada", "descartada"],
  }).notNull().default("nueva"),
  adminNotes: text("admin_notes").notNull().default(""),
  isTest: integer("is_test").notNull().default(0),
  createdAt: ts("created_at"),
  updatedAt: ts("updated_at"),
});

export const clients = sqliteTable("clients", {
  id: text("id").primaryKey(),
  profileId: text("profile_id"),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull().default(""),
  goal: text("goal").notNull().default(""),
  status: text("status", { enum: ["activo", "pausado", "inactivo"] })
    .notNull()
    .default("activo"),
  serviceId: text("service_id"),
  startDate: text("start_date").notNull().default(""),
  nextCheckIn: text("next_check_in").notNull().default(""),
  notes: text("notes").notNull().default(""),
  moduleTraining: integer("module_training").notNull().default(1),
  moduleNutrition: integer("module_nutrition").notNull().default(1),
  endDate: text("end_date").notNull().default(""),
  paymentStatus: text("payment_status", { enum: ["pendiente", "pagado", "vencido"] }).notNull().default("pendiente"),
  paymentMethod: text("payment_method").notNull().default(""),
  isTest: integer("is_test").notNull().default(0),
  createdAt: ts("created_at"),
  updatedAt: ts("updated_at"),
});

export const exercises = sqliteTable("exercises", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  muscleGroup: text("muscle_group").notNull().default(""),
  equipment: text("equipment").notNull().default(""),
  level: text("level").notNull().default("Intermedio"),
  source: text("source", { enum: ["catalogo", "propio"] }).notNull().default("propio"),
  searchText: text("search_text").notNull().default(""),
  defaultSets: text("default_sets").notNull().default("3"),
  defaultReps: text("default_reps").notNull().default("8-12"),
  restSeconds: integer("rest_seconds").notNull().default(90),
  instructions: text("instructions").notNull().default(""),
  createdAt: ts("created_at"),
  updatedAt: ts("updated_at"),
});

export const trainingPlans = sqliteTable("training_plans", {
  id: text("id").primaryKey(),
  clientId: text("client_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  active: integer("active").notNull().default(1),
  createdAt: ts("created_at"),
  updatedAt: ts("updated_at"),
});

export const planItems = sqliteTable("plan_items", {
  id: text("id").primaryKey(),
  planId: text("plan_id").notNull(),
  exerciseId: text("exercise_id"),
  exerciseName: text("exercise_name").notNull(),
  dayLabel: text("day_label").notNull().default("Día 1"),
  sets: text("sets").notNull().default("3"),
  reps: text("reps").notNull().default("8-12"),
  restSeconds: integer("rest_seconds").notNull().default(90),
  notes: text("notes").notNull().default(""),
  rir: text("rir").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const workoutSessions = sqliteTable("workout_sessions", {
  id: text("id").primaryKey(),
  clientId: text("client_id").notNull(),
  planId: text("plan_id"),
  title: text("title").notNull(),
  date: text("date").notNull(),
  durationMin: integer("duration_min"),
  notes: text("notes").notNull().default(""),
  createdAt: ts("created_at"),
});

export const nutritionPlans = sqliteTable("nutrition_plans", {
  id: text("id").primaryKey(),
  clientId: text("client_id").notNull(),
  title: text("title").notNull(),
  guidelines: text("guidelines").notNull().default(""),
  meals: text("meals").notNull().default(""),
  calories: integer("calories"),
  proteinG: integer("protein_g"),
  carbsG: integer("carbs_g"),
  fatG: integer("fat_g"),
  active: integer("active").notNull().default(1),
  createdAt: ts("created_at"),
  updatedAt: ts("updated_at"),
});

export const progressRecords = sqliteTable("progress_records", {
  id: text("id").primaryKey(),
  clientId: text("client_id").notNull(),
  date: text("date").notNull(),
  weightKg: real("weight_kg"),
  waistCm: real("waist_cm"),
  chestCm: real("chest_cm"),
  armCm: real("arm_cm"),
  thighCm: real("thigh_cm"),
  photoBlobKey: text("photo_blob_key"),
  notes: text("notes").notNull().default(""),
  createdAt: ts("created_at"),
});

export const checkIns = sqliteTable("check_ins", {
  id: text("id").primaryKey(),
  clientId: text("client_id").notNull(),
  scheduledDate: text("scheduled_date").notNull().default(""),
  status: text("status", { enum: ["pendiente", "completada", "cancelada"] })
    .notNull()
    .default("pendiente"),
  clientNotes: text("client_notes").notNull().default(""),
  coachFeedback: text("coach_feedback").notNull().default(""),
  photoBlobKey: text("photo_blob_key"),
  createdAt: ts("created_at"),
  updatedAt: ts("updated_at"),
});

export const testimonials = sqliteTable("testimonials", {
  id: text("id").primaryKey(),
  author: text("author").notNull(),
  roleLabel: text("role_label").notNull().default(""),
  text: text("text").notNull(),
  status: text("status", { enum: ["borrador", "aprobado", "publicado"] })
    .notNull()
    .default("borrador"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: ts("created_at"),
  updatedAt: ts("updated_at"),
});

export const notifications = sqliteTable("notifications", {
  id: text("id").primaryKey(),
  audience: text("audience", { enum: ["admin", "client"] }).notNull(),
  clientId: text("client_id"),
  title: text("title").notNull(),
  body: text("body").notNull().default(""),
  readAt: integer("read_at", { mode: "timestamp_ms" }),
  createdAt: ts("created_at"),
});

export const siteContent = sqliteTable("site_content", {
  key: text("key").primaryKey(),
  value: text("value").notNull().default(""),
  updatedAt: ts("updated_at"),
});

export const passwordResets = sqliteTable("password_resets", {
  id: text("id").primaryKey(),
  profileId: text("profile_id").notNull(),
  codeHash: text("code_hash").notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  used: integer("used").notNull().default(0),
  createdAt: ts("created_at"),
});

export const payments = sqliteTable("payments", {
  id: text("id").primaryKey(),
  clientId: text("client_id").notNull(),
  amountEur: real("amount_eur").notNull(),
  method: text("method", { enum: ["transferencia", "efectivo", "otro"] }).notNull().default("transferencia"),
  paidDate: text("paid_date").notNull().default(""),
  periodStart: text("period_start").notNull().default(""),
  periodEnd: text("period_end").notNull().default(""),
  notes: text("notes").notNull().default(""),
  createdAt: ts("created_at"),
});
export const messages = sqliteTable("messages", {
  id: text("id").primaryKey(),
  clientId: text("client_id").notNull(),
  sender: text("sender", { enum: ["admin", "client"] }).notNull(),
  body: text("body").notNull(),
  readAt: integer("read_at", { mode: "timestamp_ms" }),
  createdAt: ts("created_at"),
});
export const nutritionLogs = sqliteTable("nutrition_logs", {
  id: text("id").primaryKey(),
  clientId: text("client_id").notNull(),
  date: text("date").notNull(),
  compliance: integer("compliance").notNull().default(3),
  notes: text("notes").notNull().default(""),
  createdAt: ts("created_at"),
});
export const exerciseLogs = sqliteTable("exercise_logs", {
  id: text("id").primaryKey(),
  clientId: text("client_id").notNull(),
  exerciseName: text("exercise_name").notNull(),
  date: text("date").notNull(),
  weightKg: real("weight_kg"),
  reps: integer("reps"),
  rpe: real("rpe"),
  notes: text("notes").notNull().default(""),
  createdAt: ts("created_at"),
});
export const planTemplates = sqliteTable("plan_templates", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  itemsJson: text("items_json").notNull().default("[]"),
  createdAt: ts("created_at"),
  updatedAt: ts("updated_at"),
});

export const adminTransfers = sqliteTable("admin_transfers", {
  id: text("id").primaryKey(),
  codeHash: text("code_hash").notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  used: integer("used").notNull().default(0),
  createdAt: ts("created_at"),
});
