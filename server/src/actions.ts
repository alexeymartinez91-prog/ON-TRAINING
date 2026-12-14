import {
defineAction,
z,
type ActionsModule,
type Ctx,
} from "@hatch/space-sdk";
import { and, asc, desc, eq, gt, inArray, like } from "drizzle-orm";
import * as schema from "./schema";
import { MUSCLE_GROUPS, baseExerciseCounts, buildCatalog, listBaseExercises, normalizeSearch } from "./catalog";

/* ---------- helpers ---------- */
const uuid = () => crypto.randomUUID();
const now = () => new Date();
const iso = (d: Date | null | undefined) => (d ? d.toISOString() : null);

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
function randomHex(n: number): string {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return hex(b);
}
async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return hex(new Uint8Array(buf));
}
async function hashPassword(password: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: new TextEncoder().encode(salt),
      iterations: 120000,
      hash: "SHA-256",
    },
    key,
    256,
  );
  return hex(new Uint8Array(bits));
}
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

type Db = ReturnType<Ctx["db"]>;
type Profile = typeof schema.profiles.$inferSelect;
type ClientRow = typeof schema.clients.$inferSelect;

async function requireProfile(ctx: Ctx, token: string): Promise<Profile> {
  const db = ctx.db<typeof schema>();
  const tokenHash = await sha256(token);
  const [session] = await db
    .select()
    .from(schema.sessions)
    .where(eq(schema.sessions.tokenHash, tokenHash))
    .limit(1);
  if (!session || session.expiresAt.getTime() < Date.now()) {
    throw new Error("Tu sesión ha caducado. Inicia sesión de nuevo.");
  }
  const [profile] = await db
    .select()
    .from(schema.profiles)
    .where(eq(schema.profiles.id, session.profileId))
    .limit(1);
  if (!profile || profile.active !== 1) {
    throw new Error("Tu cuenta no está activa. Contacta con Oscar.");
  }
  return profile;
}
async function requireAdmin(ctx: Ctx, token: string): Promise<Profile> {
  const profile = await requireProfile(ctx, token);
  if (profile.role !== "admin") throw new Error("Solo el administrador puede hacer esto.");
  return profile;
}
async function requireClient(
  ctx: Ctx,
  token: string,
): Promise<{ profile: Profile; client: ClientRow }> {
  const profile = await requireProfile(ctx, token);
  if (profile.role !== "client") throw new Error("Esta zona es solo para clientes.");
  const db = ctx.db<typeof schema>();
  const [client] = await db
    .select()
    .from(schema.clients)
    .where(eq(schema.clients.profileId, profile.id))
    .limit(1);
  if (!client) throw new Error("Tu ficha de cliente aún no está creada. Contacta con Oscar.");
  return { profile, client };
}
async function notify(
  db: Db,
  audience: "admin" | "client",
  clientId: string | null,
  title: string,
  body: string,
) {
  await db.insert(schema.notifications).values({
    id: uuid(),
    audience,
    clientId,
    title,
    body,
    createdAt: now(),
  });
}
async function createSession(db: Db, profileId: string): Promise<string> {
  const token = randomHex(32);
  await db.insert(schema.sessions).values({
    id: uuid(),
    profileId,
    tokenHash: await sha256(token),
    expiresAt: new Date(Date.now() + 30 * 24 * 3600 * 1000),
    createdAt: now(),
  });
  return token;
}

async function storePhoto(ctx: Ctx, clientId: string, base64: string, mime: string): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(mime)) {
    throw new Error("La foto debe ser JPG, PNG o WebP.");
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  if (bytes.length > 4_500_000) throw new Error("La foto es demasiado grande (máx. 4,5 MB).");
  const key = `progress/${clientId}/${uuid()}`;
  await ctx.blobs.put(key, bytes, { contentType: mime });
  return key;
}

/* ---------- seed (solo referencia editable, sin datos falsos) ---------- */
const DEFAULT_CONTENT: Record<string, string> = {
  heroTitle: "Entrena con un plan. Come con un objetivo.",
  heroText:
    "Asesoría online personalizada 1:1 con Oscar: entrenamiento, nutrición y seguimiento adaptados a tu objetivo, tu experiencia y tu disponibilidad. Planes desde 70 €/mes, sin permanencia más allá del plan que elijas.",
  aboutTitle: "Soy Oscar, entrenador online",
  aboutText:
    "Trabajo con personas que quieren tomarse en serio su físico: un plan claro de entrenamiento y nutrición, revisiones periódicas y ajustes según tu progreso. Sin plantillas genéricas: el plan se construye contigo y se adapta a tu vida.\n\nPuedes verme y escribirme en Instagram: @oscar89_fit.",
  resultsText: "",
  instagram: "oscar89_fit",
  contactEmail: "",
  legalName: "",
  taxId: "",
  address: "",
  iban: "",
  faqText: "",
};

const PLAN_INCLUDES =
  "Plan de entrenamiento personalizado\nPlan de nutrición personalizado\nSeguimiento y revisiones periódicas\nAjustes según tu progreso\nAcceso a tu área privada y a la biblioteca de ejercicios";
const SEED_SERVICES = [
  { name: "Asesoría 1:1 · 1 mes", tagline: "Para empezar y probar el método", priceEur: 70, durationMonths: 1,
    description: "Asesoría online personalizada 1:1 durante 1 mes: entrenamiento, nutrición y seguimiento con Oscar.",
    includes: PLAN_INCLUDES },
  { name: "Asesoría 1:1 · 3 meses", tagline: "El equilibrio entre compromiso y precio", priceEur: 180, durationMonths: 3,
    description: "Asesoría online personalizada 1:1 durante 3 meses: entrenamiento, nutrición y seguimiento con Oscar.",
    includes: PLAN_INCLUDES },
  { name: "Asesoría 1:1 · 6 meses", tagline: "Para un cambio físico serio", priceEur: 350, durationMonths: 6,
    description: "Asesoría online personalizada 1:1 durante 6 meses: entrenamiento, nutrición y seguimiento con Oscar.",
    includes: PLAN_INCLUDES },
  { name: "Asesoría 1:1 · 1 año", tagline: "El mejor precio por mes", priceEur: 500, durationMonths: 12,
    description: "Asesoría online personalizada 1:1 durante 1 año: entrenamiento, nutrición y seguimiento con Oscar.",
    includes: PLAN_INCLUDES },
];
const LEGACY_SERVICE_NAMES = ["Asesoría online integral", "Plan de entrenamiento", "Plan de nutrición"];
const PRICING_VERSION = "1";
async function ensurePricingPlans(db: Db) {
  const [marker] = await db.select().from(schema.siteContent)
    .where(eq(schema.siteContent.key, "pricingVersion")).limit(1);
  if (marker?.value === PRICING_VERSION) return;
  const existing = await db.select().from(schema.services);
  for (const row of existing) {
    if (LEGACY_SERVICE_NAMES.includes(row.name) && row.active === 1) {
      await db.update(schema.services).set({ active: 0, updatedAt: now() })
        .where(eq(schema.services.id, row.id));
    }
  }
  for (let i = 0; i < SEED_SERVICES.length; i++) {
    const s = SEED_SERVICES[i]; if (!s) continue;
    const found = existing.find((r) => r.name === s.name);
    const fields = { ...s, priceLabel: `${s.priceEur} €`, active: 1, sortOrder: i, updatedAt: now() };
    if (found) {
      await db.update(schema.services).set(fields).where(eq(schema.services.id, found.id));
    } else {
      await db.insert(schema.services).values({ id: uuid(), ...fields, createdAt: now() });
    }
  }
  const [hero] = await db.select().from(schema.siteContent)
    .where(eq(schema.siteContent.key, "heroText")).limit(1);
  if (hero && hero.value.startsWith("ON TRAINING es la asesoría online de Oscar")) {
    await db.update(schema.siteContent)
      .set({ value: DEFAULT_CONTENT.heroText ?? hero.value, updatedAt: now() })
      .where(eq(schema.siteContent.key, "heroText"));
  }
  if (marker) {
    await db.update(schema.siteContent).set({ value: PRICING_VERSION, updatedAt: now() })
      .where(eq(schema.siteContent.key, "pricingVersion"));
  } else {
    await db.insert(schema.siteContent).values({ key: "pricingVersion", value: PRICING_VERSION, updatedAt: now() });
  }
}

/* Grupos de la v1 -> taxonomía actual de 16 grupos (sin perder ejercicios). */
const LEGACY_GROUP_BY_NAME: Record<string, string> = {
  "Dominadas": "Espalda dorsal",
  "Remo con barra": "Espalda dorsal",
  "Jalón al pecho": "Espalda dorsal",
  "Remo en polea baja": "Espalda dorsal",
  "Press militar con barra": "Hombro anterior",
  "Elevaciones laterales": "Hombro lateral",
  "Pájaros en polea": "Hombro posterior",
  "Sentadilla con barra": "Cuádriceps",
  "Prensa de piernas": "Cuádriceps",
  "Extensión de cuádriceps": "Cuádriceps",
  "Zancadas con mancuernas": "Cuádriceps",
  "Peso muerto rumano": "Isquiosurales y femoral",
  "Curl femoral tumbado": "Isquiosurales y femoral",
  "Elevación de gemelos de pie": "Gemelo y sóleo",
  "Crunch en polea": "Abdomen y core",
  "Plancha": "Abdomen y core",
};

const CATALOG_VERSION = "2";

/*
 * Siembra el catálogo generado (600 ejercicios × 16 grupos) una sola vez.
 * Idempotente: deduplica por nombre normalizado e id, conserva los
 * ejercicios propios existentes y remapea los grupos antiguos de la v1.
 */
async function ensureExerciseCatalog(db: Db) {
  const [marker] = await db.select().from(schema.siteContent)
    .where(eq(schema.siteContent.key, "catalogVersion")).limit(1);
  if (marker?.value === CATALOG_VERSION) return;
  const existing = await db.select().from(schema.exercises);
  const existingNames = new Set(existing.map((e) => normalizeSearch(e.name)));
  const existingIds = new Set(existing.map((e) => e.id));
  for (const row of existing) {
    const remapped = LEGACY_GROUP_BY_NAME[row.name];
    const muscleGroup = remapped ?? row.muscleGroup;
    const searchText = normalizeSearch(
      `${row.name} ${muscleGroup} ${row.equipment} ${row.level}`,
    );
    if (muscleGroup !== row.muscleGroup || row.searchText !== searchText) {
      await db.update(schema.exercises)
        .set({ muscleGroup, searchText, updatedAt: now() })
        .where(eq(schema.exercises.id, row.id));
    }
  }
  const missing = buildCatalog().filter(
    (e) => !existingNames.has(normalizeSearch(e.name)) && !existingIds.has(e.id),
  );
  const stamp = now();
  for (let i = 0; i < missing.length; i += 400) {
    const chunk = missing.slice(i, i + 400);
    await db.insert(schema.exercises).values(
      chunk.map((e) => ({
        id: e.id,
        name: e.name,
        muscleGroup: e.muscleGroup,
        equipment: e.equipment,
        level: e.level,
        source: "catalogo" as const,
        searchText: normalizeSearch(`${e.name} ${e.muscleGroup} ${e.equipment} ${e.level}`),
        defaultSets: e.defaultSets,
        defaultReps: e.defaultReps,
        restSeconds: e.restSeconds,
        instructions: e.instructions,
        createdAt: stamp,
        updatedAt: stamp,
      })),
    );
  }
  if (marker) {
    await db.update(schema.siteContent)
      .set({ value: CATALOG_VERSION, updatedAt: now() })
      .where(eq(schema.siteContent.key, "catalogVersion"));
  } else {
    await db.insert(schema.siteContent)
      .values({ key: "catalogVersion", value: CATALOG_VERSION, updatedAt: now() });
  }
}

async function seedIfEmpty(ctx: Ctx) {
  const db = ctx.db<typeof schema>();
  await ensurePricingPlans(db);
  const [heroRow] = await db.select().from(schema.siteContent)
    .where(eq(schema.siteContent.key, "heroText")).limit(1);
  if (heroRow && heroRow.value.startsWith("ON TRAINING es la asesoría online de Oscar")) {
    await db.update(schema.siteContent)
      .set({ value: DEFAULT_CONTENT.heroText ?? heroRow.value, updatedAt: now() })
      .where(eq(schema.siteContent.key, "heroText"));
  }
  await ensureExerciseCatalog(db);
  const content = await db.select().from(schema.siteContent);
  const keys = new Set(content.map((c) => c.key));
  for (const [key, value] of Object.entries(DEFAULT_CONTENT)) {
    if (!keys.has(key)) {
      await db.insert(schema.siteContent).values({ key, value, updatedAt: now() });
    }
  }
}
async function getContent(db: Db): Promise<Record<string, string>> {
  const rows = await db.select().from(schema.siteContent);
  const out: Record<string, string> = { ...DEFAULT_CONTENT };
  for (const r of rows) {
    if (r.key !== "catalogVersion" && r.key !== "pricingVersion") out[r.key] = r.value;
  }
  return out;
}

/* ---------- serializers ---------- */
const serviceOut = (s: typeof schema.services.$inferSelect) => ({
  id: s.id, name: s.name, tagline: s.tagline, description: s.description,
  includes: s.includes, priceLabel: s.priceLabel, priceEur: s.priceEur,
  durationMonths: s.durationMonths, active: s.active === 1,
  sortOrder: s.sortOrder,
});
const requestOut = (r: typeof schema.consultationRequests.$inferSelect) => ({
  id: r.id, code: r.code, fullName: r.fullName, email: r.email, phone: r.phone,
  age: r.age, goal: r.goal, experience: r.experience, availability: r.availability,
  place: r.place, serviceId: r.serviceId, serviceName: r.serviceName, extra: r.extra,
  health: r.health, status: r.status, adminNotes: r.adminNotes, isTest: r.isTest === 1,
  createdAt: iso(r.createdAt) ?? "", updatedAt: iso(r.updatedAt) ?? "",
});
const clientOut = (c: ClientRow) => ({
  id: c.id, profileId: c.profileId, fullName: c.fullName, email: c.email,
  phone: c.phone, goal: c.goal, status: c.status, serviceId: c.serviceId,
  startDate: c.startDate, nextCheckIn: c.nextCheckIn, notes: c.notes,
  moduleTraining: c.moduleTraining === 1, moduleNutrition: c.moduleNutrition === 1,
  endDate: c.endDate, paymentStatus: c.paymentStatus, paymentMethod: c.paymentMethod, isTest: c.isTest === 1,
  createdAt: iso(c.createdAt) ?? "",
});
const exerciseOut = (e: typeof schema.exercises.$inferSelect) => ({
  id: e.id, name: e.name, muscleGroup: e.muscleGroup, equipment: e.equipment,
  level: e.level, source: e.source,
  defaultSets: e.defaultSets, defaultReps: e.defaultReps, restSeconds: e.restSeconds,
  instructions: e.instructions,
});
const testimonialOut = (t: typeof schema.testimonials.$inferSelect) => ({
  id: t.id, author: t.author, roleLabel: t.roleLabel, text: t.text,
  status: t.status, sortOrder: t.sortOrder,
});
const notificationOut = (n: typeof schema.notifications.$inferSelect) => ({
  id: n.id, title: n.title, body: n.body, clientId: n.clientId,
  read: n.readAt !== null, createdAt: iso(n.createdAt) ?? "",
});

const paymentOut = (p: typeof schema.payments.$inferSelect) => ({
  id: p.id, clientId: p.clientId, amountEur: p.amountEur, method: p.method,
  paidDate: p.paidDate, periodStart: p.periodStart, periodEnd: p.periodEnd,
  notes: p.notes, createdAt: iso(p.createdAt) ?? "",
});
async function clientBundle(ctx: Ctx, db: Db, clientId: string) {
  const plans = await db.select().from(schema.trainingPlans)
    .where(eq(schema.trainingPlans.clientId, clientId))
    .orderBy(desc(schema.trainingPlans.createdAt));
  const planIds = plans.map((p) => p.id);
  const items = planIds.length
    ? await db.select().from(schema.planItems)
        .where(inArray(schema.planItems.planId, planIds))
        .orderBy(asc(schema.planItems.sortOrder))
    : [];
  const nutrition = await db.select().from(schema.nutritionPlans)
    .where(eq(schema.nutritionPlans.clientId, clientId))
    .orderBy(desc(schema.nutritionPlans.createdAt));
  const progress = await db.select().from(schema.progressRecords)
    .where(eq(schema.progressRecords.clientId, clientId))
    .orderBy(asc(schema.progressRecords.date));
  const checkIns = await db.select().from(schema.checkIns)
    .where(eq(schema.checkIns.clientId, clientId))
    .orderBy(desc(schema.checkIns.scheduledDate));
  const sessions = await db.select().from(schema.workoutSessions)
    .where(eq(schema.workoutSessions.clientId, clientId))
    .orderBy(desc(schema.workoutSessions.date))
    .limit(60);
  const payments = await db.select().from(schema.payments)
    .where(eq(schema.payments.clientId, clientId))
    .orderBy(desc(schema.payments.paidDate));
  const messages = await db.select().from(schema.messages)
    .where(eq(schema.messages.clientId, clientId))
    .orderBy(asc(schema.messages.createdAt)).limit(200);
  const nutritionLogs = await db.select().from(schema.nutritionLogs)
    .where(eq(schema.nutritionLogs.clientId, clientId))
    .orderBy(desc(schema.nutritionLogs.date)).limit(60);
  const exerciseLogs = await db.select().from(schema.exerciseLogs)
    .where(eq(schema.exerciseLogs.clientId, clientId))
    .orderBy(desc(schema.exerciseLogs.date)).limit(200);
  return {
    payments: payments.map(paymentOut),
    messages: messages.map((m) => ({
      id: m.id, sender: m.sender, body: m.body,
      read: m.readAt !== null, createdAt: iso(m.createdAt) ?? "",
    })),
    nutritionLogs: nutritionLogs.map((n) => ({
      id: n.id, date: n.date, compliance: n.compliance, notes: n.notes,
    })),
    exerciseLogs: exerciseLogs.map((e) => ({
      id: e.id, exerciseName: e.exerciseName, date: e.date,
      weightKg: e.weightKg, reps: e.reps, rpe: e.rpe, notes: e.notes,
    })),
    plans: plans.map((p) => ({
      id: p.id, title: p.title, description: p.description, active: p.active === 1,
      items: items.filter((i) => i.planId === p.id).map((i) => ({
        id: i.id, exerciseId: i.exerciseId, exerciseName: i.exerciseName,
        dayLabel: i.dayLabel, sets: i.sets, reps: i.reps,
        restSeconds: i.restSeconds, notes: i.notes, rir: i.rir,
      })),
    })),
    nutrition: nutrition.map((n) => ({
      id: n.id, title: n.title, guidelines: n.guidelines, meals: n.meals,
      active: n.active === 1, calories: n.calories, proteinG: n.proteinG,
      carbsG: n.carbsG, fatG: n.fatG,
    })),
    progress: await Promise.all(progress.map(async (p) => ({
      id: p.id, date: p.date, weightKg: p.weightKg, waistCm: p.waistCm,
      chestCm: p.chestCm, armCm: p.armCm, thighCm: p.thighCm,
      photoUrl: p.photoBlobKey ? await ctx.blobs.getUrl(p.photoBlobKey).catch(() => null) : null,
      notes: p.notes,
    }))),
    checkIns: await Promise.all(checkIns.map(async (c) => ({
      id: c.id, scheduledDate: c.scheduledDate, status: c.status,
      clientNotes: c.clientNotes, coachFeedback: c.coachFeedback,
      photoUrl: c.photoBlobKey ? await ctx.blobs.getUrl(c.photoBlobKey).catch(() => null) : null,
      createdAt: iso(c.createdAt) ?? "",
    }))),
    sessions: sessions.map((s) => ({
      id: s.id, title: s.title, date: s.date, durationMin: s.durationMin,
      notes: s.notes, planId: s.planId,
    })),
  };
}

/* ---------- shared zod shapes ---------- */
const serviceSchema = z.object({
  id: z.string(), name: z.string(), tagline: z.string(), description: z.string(),
  includes: z.string(), priceLabel: z.string(), priceEur: z.number(),
  durationMonths: z.number(), active: z.boolean(), sortOrder: z.number(),
});
const testimonialSchema = z.object({
  id: z.string(), author: z.string(), roleLabel: z.string(), text: z.string(),
  status: z.enum(["borrador", "aprobado", "publicado"]), sortOrder: z.number(),
});
const profileSchema = z.object({
  id: z.string(), email: z.string(), fullName: z.string(), phone: z.string(),
  role: z.enum(["admin", "client"]),
});
const okSchema = z.object({ ok: z.boolean() });
const paymentSchema = z.object({
  id: z.string(), clientId: z.string(), amountEur: z.number(),
  method: z.enum(["transferencia", "efectivo", "otro"]),
  paidDate: z.string(), periodStart: z.string(), periodEnd: z.string(),
  notes: z.string(), createdAt: z.string(),
});
const bundleSchema = z.object({
  payments: z.array(paymentSchema),
  messages: z.array(z.object({
    id: z.string(), sender: z.enum(["admin", "client"]), body: z.string(),
    read: z.boolean(), createdAt: z.string(),
  })),
  nutritionLogs: z.array(z.object({
    id: z.string(), date: z.string(), compliance: z.number(), notes: z.string(),
  })),
  exerciseLogs: z.array(z.object({
    id: z.string(), exerciseName: z.string(), date: z.string(),
    weightKg: z.number().nullable(), reps: z.number().nullable(),
    rpe: z.number().nullable(), notes: z.string(),
  })),
  plans: z.array(z.object({
    id: z.string(), title: z.string(), description: z.string(), active: z.boolean(),
    items: z.array(z.object({
      id: z.string(), exerciseId: z.string().nullable(), exerciseName: z.string(),
      dayLabel: z.string(), sets: z.string(), reps: z.string(),
      restSeconds: z.number(), notes: z.string(), rir: z.string(),
    })),
  })),
  nutrition: z.array(z.object({
    id: z.string(), title: z.string(), guidelines: z.string(), meals: z.string(),
    active: z.boolean(), calories: z.number().nullable(), proteinG: z.number().nullable(),
    carbsG: z.number().nullable(), fatG: z.number().nullable(),
  })),
  progress: z.array(z.object({
    id: z.string(), date: z.string(), weightKg: z.number().nullable(),
    waistCm: z.number().nullable(), chestCm: z.number().nullable(),
    armCm: z.number().nullable(), thighCm: z.number().nullable(),
    photoUrl: z.string().nullable(), notes: z.string(),
  })),
  checkIns: z.array(z.object({
    id: z.string(), scheduledDate: z.string(),
    status: z.enum(["pendiente", "completada", "cancelada"]),
    clientNotes: z.string(), coachFeedback: z.string(),
    photoUrl: z.string().nullable(), createdAt: z.string(),
  })),
  sessions: z.array(z.object({
    id: z.string(), title: z.string(), date: z.string(),
    durationMin: z.number().nullable(), notes: z.string(),
    planId: z.string().nullable(),
  })),
});
const clientSchema = z.object({
  id: z.string(), profileId: z.string().nullable(), fullName: z.string(),
  email: z.string(), phone: z.string(), goal: z.string(),
  status: z.enum(["activo", "pausado", "inactivo"]), serviceId: z.string().nullable(),
  startDate: z.string(), nextCheckIn: z.string(), notes: z.string(),
  moduleTraining: z.boolean(), moduleNutrition: z.boolean(),
  endDate: z.string(), paymentStatus: z.enum(["pendiente", "pagado", "vencido"]),
  paymentMethod: z.string(), isTest: z.boolean(), createdAt: z.string(),
});
const requestSchema = z.object({
  id: z.string(), code: z.string(), fullName: z.string(), email: z.string(),
  phone: z.string(), age: z.number().nullable(), goal: z.string(),
  experience: z.string(), availability: z.string(), place: z.string(),
  serviceId: z.string().nullable(), serviceName: z.string(), extra: z.string(),
  health: z.string(),
  status: z.enum(["nueva", "contactada", "en_revision", "aceptada", "descartada"]),
  adminNotes: z.string(), isTest: z.boolean(), createdAt: z.string(), updatedAt: z.string(),
});
const exerciseSchema = z.object({
  id: z.string(), name: z.string(), muscleGroup: z.string(), equipment: z.string(),
  level: z.string(), source: z.enum(["catalogo", "propio"]),
  defaultSets: z.string(), defaultReps: z.string(), restSeconds: z.number(),
  instructions: z.string(),
});
const exerciseLibrarySchema = z.object({
  total: z.number(),
  baseTotal: z.number(),
  distinctBaseNames: z.number(),
  featuredTotal: z.number(),
  groups: z.array(z.object({ name: z.string(), count: z.number(), baseCount: z.number() })),
  equipments: z.array(z.string()),
});
const baseExerciseSchema = z.object({
  id: z.string(), name: z.string(), muscleGroup: z.string(),
  equipmentOptions: z.array(z.string()), level: z.string(), featured: z.boolean(),
  primaryMuscles: z.string(), secondaryMuscles: z.string(), joints: z.string(),
  cue: z.string(), technique: z.array(z.string()), mistakes: z.array(z.string()),
  alternatives: z.array(z.string()), defaultSets: z.string(),
  defaultReps: z.string(), restSeconds: z.number(),
});

async function exerciseLibrary(db: Db) {
  const rows = await db
    .select({ muscleGroup: schema.exercises.muscleGroup, equipment: schema.exercises.equipment })
    .from(schema.exercises);
  const counts = new Map<string, number>();
  const equipments = new Set<string>();
  for (const row of rows) {
    if (row.muscleGroup) counts.set(row.muscleGroup, (counts.get(row.muscleGroup) ?? 0) + 1);
    if (row.equipment) equipments.add(row.equipment);
  }
  const ordered = [
    ...MUSCLE_GROUPS.filter((g) => counts.has(g)),
    ...[...counts.keys()].filter((g) => !MUSCLE_GROUPS.includes(g)).sort(),
  ];
  const baseCounts = baseExerciseCounts();
  const baseByGroup = new Map(baseCounts.groups.map((g) => [g.name, g.baseCount]));
  return {
    total: rows.length,
    baseTotal: baseCounts.baseTotal,
    distinctBaseNames: baseCounts.distinctBaseNames,
    featuredTotal: baseCounts.featuredTotal,
    groups: ordered.map((name) => ({
      name, count: counts.get(name) ?? 0, baseCount: baseByGroup.get(name) ?? 0,
    })),
    equipments: [...equipments].sort((a, b) => a.localeCompare(b, "es")),
  };
}
const exerciseSearchRequest = {
  query: z.string().max(120).default(""),
  muscleGroup: z.string().max(80).default(""),
  equipment: z.string().max(80).default(""),
  level: z.string().max(40).default(""),
  limit: z.number().int().min(1).max(100).default(48),
  offset: z.number().int().min(0).max(100000).default(0),
};
const exerciseSearchResponse = z.object({
  exercises: z.array(exerciseSchema),
  total: z.number(),
  library: exerciseLibrarySchema,
});
type ExerciseSearchArgs = {
  query: string; muscleGroup: string; equipment: string;
  level: string; limit: number; offset: number;
};
async function searchExerciseRows(db: Db, args: ExerciseSearchArgs) {
  const conditions = [];
  if (args.muscleGroup) conditions.push(eq(schema.exercises.muscleGroup, args.muscleGroup));
  if (args.equipment) conditions.push(eq(schema.exercises.equipment, args.equipment));
  if (args.level) conditions.push(eq(schema.exercises.level, args.level));
  for (const term of normalizeSearch(args.query).split(/\s+/).filter(Boolean)) {
    const safe = term.replace(/[%_\\]/g, "");
    if (safe) conditions.push(like(schema.exercises.searchText, `%${safe}%`));
  }
  const where = conditions.length ? and(...conditions) : undefined;
  const rows = await db.select().from(schema.exercises)
    .where(where)
    .orderBy(asc(schema.exercises.muscleGroup), asc(schema.exercises.name))
    .limit(args.limit)
    .offset(args.offset);
  const totalRows = await db.select({ id: schema.exercises.id })
    .from(schema.exercises).where(where);
  return {
    exercises: rows.map(exerciseOut),
    total: totalRows.length,
    library: await exerciseLibrary(db),
  };
}
const notificationSchema = z.object({
  id: z.string(), title: z.string(), body: z.string(),
  clientId: z.string().nullable(), read: z.boolean(), createdAt: z.string(),
});
const tokenReq = z.object({ token: z.string().min(10) });

/* ---------- borrado completo de un cliente (incl. cuenta y fotos) ---------- */
async function deleteClientCascade(ctx: Ctx, db: Db, client: ClientRow): Promise<void> {
  const plans = await db.select({ id: schema.trainingPlans.id }).from(schema.trainingPlans)
    .where(eq(schema.trainingPlans.clientId, client.id));
  for (const plan of plans) {
    await db.delete(schema.planItems).where(eq(schema.planItems.planId, plan.id));
  }
  await db.delete(schema.trainingPlans).where(eq(schema.trainingPlans.clientId, client.id));
  await db.delete(schema.nutritionPlans).where(eq(schema.nutritionPlans.clientId, client.id));
  const progress = await db.select().from(schema.progressRecords)
    .where(eq(schema.progressRecords.clientId, client.id));
  const checkIns = await db.select().from(schema.checkIns)
    .where(eq(schema.checkIns.clientId, client.id));
  for (const row of [...progress, ...checkIns]) {
    if (row.photoBlobKey) {
      try { await ctx.blobs.delete(row.photoBlobKey); } catch { /* blob ya ausente */ }
    }
  }
  await db.delete(schema.progressRecords).where(eq(schema.progressRecords.clientId, client.id));
  await db.delete(schema.checkIns).where(eq(schema.checkIns.clientId, client.id));
  await db.delete(schema.workoutSessions).where(eq(schema.workoutSessions.clientId, client.id));
  await db.delete(schema.payments).where(eq(schema.payments.clientId, client.id));
  await db.delete(schema.messages).where(eq(schema.messages.clientId, client.id));
  await db.delete(schema.nutritionLogs).where(eq(schema.nutritionLogs.clientId, client.id));
  await db.delete(schema.exerciseLogs).where(eq(schema.exerciseLogs.clientId, client.id));
  await db.delete(schema.notifications).where(eq(schema.notifications.clientId, client.id));
  await db.delete(schema.clients).where(eq(schema.clients.id, client.id));
  if (client.profileId) {
    await db.delete(schema.sessions).where(eq(schema.sessions.profileId, client.profileId));
    await db.delete(schema.passwordResets).where(eq(schema.passwordResets.profileId, client.profileId));
    await db.delete(schema.profiles).where(eq(schema.profiles.id, client.profileId));
  }
}

export const Actions = {
  getPublicSite: defineAction({
    description: "Devuelve el contenido público de ON TRAINING: servicios activos, testimonios publicados, textos editables y si falta la configuración inicial del administrador.",
    request: z.object({}),
    response: z.object({
      needsSetup: z.boolean(),
      services: z.array(serviceSchema),
      testimonials: z.array(testimonialSchema),
      content: z.record(z.string(), z.string()),
      exerciseLibrary: exerciseLibrarySchema,
    }),
    async handler(ctx) {
      await seedIfEmpty(ctx);
      const db = ctx.db<typeof schema>();
      const services = await db.select().from(schema.services)
        .where(eq(schema.services.active, 1))
        .orderBy(asc(schema.services.sortOrder));
      const testimonials = await db.select().from(schema.testimonials)
        .where(eq(schema.testimonials.status, "publicado"))
        .orderBy(asc(schema.testimonials.sortOrder));
      const admins = await db.select({ id: schema.profiles.id }).from(schema.profiles)
        .where(eq(schema.profiles.role, "admin")).limit(1);
      return {
        needsSetup: admins.length === 0,
        services: services.map(serviceOut),
        testimonials: testimonials.map(testimonialOut),
        content: { ...(await getContent(db)), iban: "" },
        exerciseLibrary: await exerciseLibrary(db),
      };
    },
  }),

  submitRequest: defineAction({
    description: "Guarda una solicitud de asesoría del formulario público con validación de servidor, consentimiento y protección antispam, y genera su código OT.",
    request: z.object({
      fullName: z.string().trim().min(2, "Escribe tu nombre y apellidos.").max(120),
      email: z.string().trim().email("Escribe un email válido.").max(160),
      phone: z.string().trim().max(30).default(""),
      age: z.number().int().min(14).max(99).nullable().default(null),
      goal: z.string().trim().min(1, "Elige tu objetivo.").max(120),
      experience: z.string().trim().max(120).default(""),
      availability: z.string().trim().max(120).default(""),
      place: z.string().trim().max(120).default(""),
      serviceId: z.string().max(80).nullable().default(null),
      extra: z.string().trim().max(2000).default(""),
      health: z.string().trim().max(2000).default(""),
      consent: z.boolean(),
      website: z.string().max(200).default(""),
    }),
    response: z.object({ code: z.string() }),
    async handler(ctx, args) {
      if (args.website.trim() !== "") {
        // Honeypot: respuesta neutra sin guardar nada.
        return { code: `OT-${new Date().getFullYear()}-0000` };
      }
      if (!args.consent) throw new Error("Debes aceptar la política de privacidad para enviar la solicitud.");
      await seedIfEmpty(ctx);
      const db = ctx.db<typeof schema>();
      const email = args.email.toLowerCase();
      const hourAgo = new Date(Date.now() - 3600 * 1000);
      const recent = await db.select({ id: schema.consultationRequests.id })
        .from(schema.consultationRequests)
        .where(and(
          eq(schema.consultationRequests.email, email),
          gt(schema.consultationRequests.createdAt, hourAgo),
        ));
      if (recent.length >= 3) {
        throw new Error("Ya hemos recibido varias solicitudes con este email en la última hora. Espera un poco o escribe por Instagram.");
      }
      let serviceName = "";
      if (args.serviceId) {
        const [svc] = await db.select().from(schema.services)
          .where(eq(schema.services.id, args.serviceId)).limit(1);
        if (svc) serviceName = svc.name;
      }
      const year = new Date().getFullYear();
      let code = "";
      for (let attempt = 0; attempt < 8; attempt++) {
        const candidate = `OT-${year}-${String(Math.floor(1000 + Math.random() * 9000))}`;
        const [clash] = await db.select({ id: schema.consultationRequests.id })
          .from(schema.consultationRequests)
          .where(eq(schema.consultationRequests.code, candidate)).limit(1);
        if (!clash) { code = candidate; break; }
      }
      if (!code) throw new Error("No se pudo generar el código de solicitud. Inténtalo de nuevo.");
      await db.insert(schema.consultationRequests).values({
        id: uuid(), code, fullName: args.fullName, email, phone: args.phone,
        age: args.age, goal: args.goal, experience: args.experience,
        availability: args.availability, place: args.place,
        serviceId: args.serviceId, serviceName, extra: args.extra, health: args.health,
        status: "nueva", adminNotes: "", createdAt: now(), updatedAt: now(),
      });
      await notify(db, "admin", null, `Nueva solicitud ${code}`,
        `${args.fullName} · ${args.goal}${serviceName ? ` · ${serviceName}` : ""}`);
      ctx.invalidateQueries();
      return { code };
    },
  }),

  setupAdmin: defineAction({
    description: "Crea la cuenta inicial del administrador (Oscar) solo si todavía no existe ninguna, y devuelve la sesión.",
    request: z.object({
      fullName: z.string().trim().min(2).max(120),
      email: z.string().trim().email().max(160),
      password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres.").max(200),
    }),
    response: z.object({ token: z.string(), profile: profileSchema }),
    async handler(ctx, args) {
      await seedIfEmpty(ctx);
      const db = ctx.db<typeof schema>();
      const admins = await db.select({ id: schema.profiles.id }).from(schema.profiles)
        .where(eq(schema.profiles.role, "admin")).limit(1);
      if (admins.length > 0) throw new Error("La configuración inicial ya está hecha. Inicia sesión.");
      const salt = randomHex(16);
      const profile: Profile = {
        id: uuid(), email: args.email.toLowerCase(),
        passwordHash: await hashPassword(args.password, salt), passwordSalt: salt,
        role: "admin", fullName: args.fullName, phone: "", active: 1, isTest: 0,
        createdAt: now(), updatedAt: now(),
      };
      await db.insert(schema.profiles).values(profile);
      const token = await createSession(db, profile.id);
      ctx.invalidateQueries();
      return { token, profile: { id: profile.id, email: profile.email, fullName: profile.fullName, phone: "", role: "admin" as const } };
    },
  }),

  login: defineAction({
    description: "Inicia sesión con email y contraseña verificados en el servidor y devuelve un token de sesión.",
    request: z.object({
      email: z.string().trim().email().max(160),
      password: z.string().min(1).max(200),
    }),
    response: z.object({ token: z.string(), profile: profileSchema }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [profile] = await db.select().from(schema.profiles)
        .where(eq(schema.profiles.email, args.email.toLowerCase())).limit(1);
      if (!profile || profile.active !== 1) {
        throw new Error("Email o contraseña incorrectos.");
      }
      const hash = await hashPassword(args.password, profile.passwordSalt);
      if (!timingSafeEqual(hash, profile.passwordHash)) {
        throw new Error("Email o contraseña incorrectos.");
      }
      const token = await createSession(db, profile.id);
      return {
        token,
        profile: {
          id: profile.id, email: profile.email, fullName: profile.fullName,
          phone: profile.phone, role: profile.role,
        },
      };
    },
  }),

  logout: defineAction({
    description: "Cierra la sesión invalidando el token en el servidor.",
    request: tokenReq,
    response: okSchema,
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.sessions)
        .where(eq(schema.sessions.tokenHash, await sha256(args.token)));
      return { ok: true };
    },
  }),

  me: defineAction({
    description: "Devuelve el perfil de la sesión actual, validado en el servidor.",
    request: tokenReq,
    response: z.object({ profile: profileSchema }),
    async handler(ctx, args) {
      const p = await requireProfile(ctx, args.token);
      return { profile: { id: p.id, email: p.email, fullName: p.fullName, phone: p.phone, role: p.role } };
    },
  }),

  changePassword: defineAction({
    description: "Cambia la contraseña de la cuenta de la sesión tras verificar la actual.",
    request: z.object({
      token: z.string().min(10),
      currentPassword: z.string().min(1).max(200),
      newPassword: z.string().min(8, "La nueva contraseña debe tener al menos 8 caracteres.").max(200),
    }),
    response: okSchema,
    async handler(ctx, args) {
      const profile = await requireProfile(ctx, args.token);
      const hash = await hashPassword(args.currentPassword, profile.passwordSalt);
      if (!timingSafeEqual(hash, profile.passwordHash)) {
        throw new Error("La contraseña actual no es correcta.");
      }
      const db = ctx.db<typeof schema>();
      const salt = randomHex(16);
      await db.update(schema.profiles)
        .set({ passwordSalt: salt, passwordHash: await hashPassword(args.newPassword, salt), updatedAt: now() })
        .where(eq(schema.profiles.id, profile.id));
      return { ok: true };
    },
  }),

  requestPasswordReset: defineAction({
    description: "Genera un código de recuperación de contraseña y avisa al administrador para que se lo pase al cliente.",
    request: z.object({ email: z.string().trim().email().max(160) }),
    response: z.object({ message: z.string() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [profile] = await db.select().from(schema.profiles)
        .where(eq(schema.profiles.email, args.email.toLowerCase())).limit(1);
      if (profile && profile.role === "client") {
        const code = String(Math.floor(100000 + Math.random() * 900000));
        await db.insert(schema.passwordResets).values({
          id: uuid(), profileId: profile.id, codeHash: await sha256(code),
          expiresAt: new Date(Date.now() + 2 * 3600 * 1000), used: 0, createdAt: now(),
        });
        await notify(db, "admin", null, "Recuperación de contraseña",
          `${profile.fullName} (${profile.email}) ha pedido recuperar su contraseña. Código válido 2 horas: ${code}. Pásaselo solo a esa persona.`);
        ctx.invalidateQueries();
      }
      return {
        message: "Si el email corresponde a una cuenta de cliente, Oscar recibirá un código de recuperación y te lo pasará. El código caduca en 2 horas.",
      };
    },
  }),

  resetPassword: defineAction({
    description: "Restablece la contraseña con el código de recuperación generado por el sistema.",
    request: z.object({
      email: z.string().trim().email().max(160),
      code: z.string().trim().min(4).max(12),
      newPassword: z.string().min(8).max(200),
    }),
    response: okSchema,
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [profile] = await db.select().from(schema.profiles)
        .where(eq(schema.profiles.email, args.email.toLowerCase())).limit(1);
      if (!profile) throw new Error("Código no válido o caducado.");
      const resets = await db.select().from(schema.passwordResets)
        .where(and(eq(schema.passwordResets.profileId, profile.id), eq(schema.passwordResets.used, 0)))
        .orderBy(desc(schema.passwordResets.createdAt)).limit(5);
      const codeHash = await sha256(args.code);
      const match = resets.find(
        (r) => timingSafeEqual(r.codeHash, codeHash) && r.expiresAt.getTime() > Date.now(),
      );
      if (!match) throw new Error("Código no válido o caducado.");
      const salt = randomHex(16);
      await db.update(schema.profiles)
        .set({ passwordSalt: salt, passwordHash: await hashPassword(args.newPassword, salt), updatedAt: now() })
        .where(eq(schema.profiles.id, profile.id));
      await db.update(schema.passwordResets).set({ used: 1 })
        .where(eq(schema.passwordResets.id, match.id));
      await db.delete(schema.sessions).where(eq(schema.sessions.profileId, profile.id));
      return { ok: true };
    },
  }),

  adminDashboard: defineAction({
    description: "Resumen del panel de Oscar: indicadores, solicitudes recientes, revisiones próximas y notificaciones.",
    request: tokenReq,
    response: z.object({
      activeClients: z.number(), newRequests: z.number(), pendingRequests: z.number(),
      upcomingCheckIns: z.number(), unreadNotifications: z.number(),
      recentRequests: z.array(requestSchema),
      notifications: z.array(notificationSchema),
      revenueMonthEur: z.number(), revenueTotalEur: z.number(),
      pendingPayments: z.number(), totalClients: z.number(),
      checkInsAwaitingReply: z.number(),
      renewals: z.array(z.object({
        clientId: z.string(), clientName: z.string(), endDate: z.string(),
        paymentStatus: z.string(),
      })),
      upcoming: z.array(z.object({
        id: z.string(), clientId: z.string(), clientName: z.string(),
        scheduledDate: z.string(), status: z.string(),
      })),
      revenueByMonth: z.array(z.object({ month: z.string(), amountEur: z.number() })),
      testClients: z.number(), testRequests: z.number(),
    }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const clients = await db.select().from(schema.clients);
      const requests = await db.select().from(schema.consultationRequests)
        .orderBy(desc(schema.consultationRequests.createdAt));
      const checkIns = await db.select().from(schema.checkIns)
        .where(eq(schema.checkIns.status, "pendiente"))
        .orderBy(asc(schema.checkIns.scheduledDate));
      const notifications = await db.select().from(schema.notifications)
        .where(eq(schema.notifications.audience, "admin"))
        .orderBy(desc(schema.notifications.createdAt)).limit(30);
      const allPayments = await db.select().from(schema.payments);
      const allCheckIns = await db.select().from(schema.checkIns);
      const monthPrefix = new Date().toISOString().slice(0, 7);
      const nameById = new Map(clients.map((c) => [c.id, c.fullName]));
      const today = new Date().toISOString().slice(0, 10);
      return {
        activeClients: clients.filter((c) => c.status === "activo").length,
        newRequests: requests.filter((r) => r.status === "nueva").length,
        pendingRequests: requests.filter((r) => ["nueva", "contactada", "en_revision"].includes(r.status)).length,
        upcomingCheckIns: checkIns.filter((c) => c.scheduledDate >= today).length,
        unreadNotifications: notifications.filter((n) => n.readAt === null).length,
        revenueMonthEur: allPayments.filter((x) => x.paidDate.startsWith(monthPrefix))
          .reduce((sum, x) => sum + x.amountEur, 0),
        revenueTotalEur: allPayments.reduce((sum, x) => sum + x.amountEur, 0),
        pendingPayments: clients.filter((c) => c.status === "activo" && c.paymentStatus !== "pagado").length,
        totalClients: clients.length,
        checkInsAwaitingReply: allCheckIns.filter((c) => c.clientNotes && !c.coachFeedback).length,
        renewals: clients
          .filter((c) => c.endDate && c.status === "activo")
          .sort((a, b) => a.endDate.localeCompare(b.endDate))
          .slice(0, 8)
          .map((c) => ({ clientId: c.id, clientName: c.fullName, endDate: c.endDate, paymentStatus: c.paymentStatus })),
        recentRequests: requests.slice(0, 6).map(requestOut),
        notifications: notifications.map(notificationOut),
        upcoming: checkIns.slice(0, 8).map((c) => ({
          id: c.id, clientId: c.clientId,
          clientName: nameById.get(c.clientId) ?? "Cliente",
          scheduledDate: c.scheduledDate, status: c.status,
        })),
        revenueByMonth: Array.from({ length: 6 }, (_, i) => {
          const d = new Date(); d.setMonth(d.getMonth() - (5 - i));
          const month = d.toISOString().slice(0, 7);
          return {
            month,
            amountEur: allPayments.filter((x) => x.paidDate.startsWith(month))
              .reduce((sum, x) => sum + x.amountEur, 0),
          };
        }),
        testClients: clients.filter((c) => c.isTest === 1).length,
        testRequests: requests.filter((r) => r.isTest === 1).length,
      };
    },
  }),

  listRequests: defineAction({
    description: "Lista las solicitudes de asesoría para el administrador, opcionalmente filtradas por estado.",
    request: z.object({
      token: z.string().min(10),
      status: z.enum(["todas", "nueva", "contactada", "en_revision", "aceptada", "descartada"]).default("todas"),
    }),
    response: z.object({ requests: z.array(requestSchema) }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.consultationRequests)
        .orderBy(desc(schema.consultationRequests.createdAt)).limit(300);
      return {
        requests: rows
          .filter((r) => args.status === "todas" || r.status === args.status)
          .map(requestOut),
      };
    },
  }),

  updateRequest: defineAction({
    description: "Cambia el estado y las notas internas de una solicitud de asesoría.",
    request: z.object({
      token: z.string().min(10), id: z.string().min(1),
      status: z.enum(["nueva", "contactada", "en_revision", "aceptada", "descartada"]),
      adminNotes: z.string().max(4000).default(""),
    }),
    response: okSchema,
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.update(schema.consultationRequests)
        .set({ status: args.status, adminNotes: args.adminNotes, updatedAt: now() })
        .where(eq(schema.consultationRequests.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteRequest: defineAction({
    description: "Elimina una solicitud de asesoría.",
    request: z.object({ token: z.string().min(10), id: z.string().min(1) }),
    response: okSchema,
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.consultationRequests)
        .where(eq(schema.consultationRequests.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  listClients: defineAction({
    description: "Lista todos los clientes para el administrador.",
    request: tokenReq,
    response: z.object({ clients: z.array(clientSchema) }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.clients)
        .orderBy(asc(schema.clients.fullName));
      return { clients: rows.map(clientOut) };
    },
  }),

  saveClient: defineAction({
    description: "Crea o edita un cliente; al crear puede generar su cuenta de acceso con contraseña temporal y convertir una solicitud aceptada.",
    request: z.object({
      token: z.string().min(10),
      id: z.string().nullable().default(null),
      fullName: z.string().trim().min(2).max(120),
      email: z.string().trim().email().max(160),
      phone: z.string().trim().max(30).default(""),
      goal: z.string().trim().max(300).default(""),
      status: z.enum(["activo", "pausado", "inactivo"]).default("activo"),
      serviceId: z.string().nullable().default(null),
      startDate: z.string().max(20).default(""),
      nextCheckIn: z.string().max(20).default(""),
      notes: z.string().max(4000).default(""),
      moduleTraining: z.boolean().default(true),
      moduleNutrition: z.boolean().default(true),
      endDate: z.string().max(20).default(""),
      paymentStatus: z.enum(["pendiente", "pagado", "vencido"]).default("pendiente"),
      paymentMethod: z.string().trim().max(40).default(""),
      createAccount: z.boolean().default(false),
      temporaryPassword: z.string().max(200).default(""),
      fromRequestId: z.string().nullable().default(null),
    }),
    response: z.object({ client: clientSchema }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const email = args.email.toLowerCase();
      let endDate = args.endDate;
      if (!endDate && args.startDate && args.serviceId) {
        const [svc] = await db.select().from(schema.services)
          .where(eq(schema.services.id, args.serviceId)).limit(1);
        if (svc && svc.durationMonths > 0) {
          const d = new Date(`${args.startDate}T00:00:00`);
          d.setMonth(d.getMonth() + svc.durationMonths);
          endDate = d.toISOString().slice(0, 10);
        }
      }
      const fields = {
        endDate, paymentStatus: args.paymentStatus, paymentMethod: args.paymentMethod,
        fullName: args.fullName, email, phone: args.phone, goal: args.goal,
        status: args.status, serviceId: args.serviceId, startDate: args.startDate,
        nextCheckIn: args.nextCheckIn, notes: args.notes,
        moduleTraining: args.moduleTraining ? 1 : 0,
        moduleNutrition: args.moduleNutrition ? 1 : 0, updatedAt: now(),
      };
      let isTest = 0;
      if (args.fromRequestId) {
        const [req] = await db.select().from(schema.consultationRequests)
          .where(eq(schema.consultationRequests.id, args.fromRequestId)).limit(1);
        if (req?.isTest === 1) isTest = 1;
      }
      let client: ClientRow;
      if (args.id) {
        await db.update(schema.clients).set(fields)
          .where(eq(schema.clients.id, args.id));
        const [row] = await db.select().from(schema.clients)
          .where(eq(schema.clients.id, args.id)).limit(1);
        if (!row) throw new Error("Cliente no encontrado.");
        client = row;
        if (client.profileId) {
          await db.update(schema.profiles)
            .set({
              fullName: args.fullName, phone: args.phone,
              active: args.status === "inactivo" ? 0 : 1, updatedAt: now(),
            })
            .where(eq(schema.profiles.id, client.profileId));
        }
      } else {
        let profileId: string | null = null;
        if (args.createAccount) {
          if (args.temporaryPassword.length < 8) {
            throw new Error("La contraseña temporal debe tener al menos 8 caracteres.");
          }
          const [existing] = await db.select({ id: schema.profiles.id })
            .from(schema.profiles).where(eq(schema.profiles.email, email)).limit(1);
          if (existing) throw new Error("Ya existe una cuenta con ese email.");
          const salt = randomHex(16);
          profileId = uuid();
          await db.insert(schema.profiles).values({
            id: profileId, email,
            passwordHash: await hashPassword(args.temporaryPassword, salt),
            passwordSalt: salt, role: "client", fullName: args.fullName,
            phone: args.phone, active: 1, isTest, createdAt: now(), updatedAt: now(),
          });
        }
        client = {
          id: uuid(), profileId, isTest, ...fields,
          moduleTraining: fields.moduleTraining, moduleNutrition: fields.moduleNutrition,
          createdAt: now(), updatedAt: now(),
        };
        await db.insert(schema.clients).values(client);
        if (args.fromRequestId) {
          await db.update(schema.consultationRequests)
            .set({ status: "aceptada", updatedAt: now() })
            .where(eq(schema.consultationRequests.id, args.fromRequestId));
        }
        await notify(db, "client", client.id, "Bienvenido/a a ON TRAINING",
          "Tu área privada ya está activa. Aquí verás tu plan, tu nutrición y tus revisiones.");
      }
      ctx.invalidateQueries();
      return { client: clientOut(client) };
    },
  }),

  resetClientPassword: defineAction({
    description: "El administrador asigna una nueva contraseña temporal a la cuenta de un cliente.",
    request: z.object({
      token: z.string().min(10), clientId: z.string().min(1),
      newPassword: z.string().min(8, "La contraseña debe tener al menos 8 caracteres.").max(200),
    }),
    response: okSchema,
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const [client] = await db.select().from(schema.clients)
        .where(eq(schema.clients.id, args.clientId)).limit(1);
      if (!client?.profileId) throw new Error("Este cliente no tiene cuenta de acceso creada.");
      const salt = randomHex(16);
      await db.update(schema.profiles)
        .set({ passwordSalt: salt, passwordHash: await hashPassword(args.newPassword, salt), updatedAt: now() })
        .where(eq(schema.profiles.id, client.profileId));
      await db.delete(schema.sessions).where(eq(schema.sessions.profileId, client.profileId));
      return { ok: true };
    },
  }),

  getClientDetail: defineAction({
    description: "Detalle completo de un cliente para el administrador: planes, nutrición, progreso, revisiones y sesiones.",
    request: z.object({ token: z.string().min(10), clientId: z.string().min(1) }),
    response: z.object({ client: clientSchema, bundle: bundleSchema }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const [client] = await db.select().from(schema.clients)
        .where(eq(schema.clients.id, args.clientId)).limit(1);
      if (!client) throw new Error("Cliente no encontrado.");
      return { client: clientOut(client), bundle: await clientBundle(ctx, db, client.id) };
    },
  }),

  saveTrainingPlan: defineAction({
    description: "Crea o edita el plan de entrenamiento de un cliente con sus ejercicios por día.",
    request: z.object({
      token: z.string().min(10), clientId: z.string().min(1),
      id: z.string().nullable().default(null),
      title: z.string().trim().min(2).max(160),
      description: z.string().max(4000).default(""),
      active: z.boolean().default(true),
      items: z.array(z.object({
        exerciseId: z.string().nullable().default(null),
        exerciseName: z.string().trim().min(1).max(160),
        dayLabel: z.string().trim().min(1).max(60),
        sets: z.string().trim().max(20).default("3"),
        reps: z.string().trim().max(40).default("8-12"),
        restSeconds: z.number().int().min(0).max(1800).default(90),
        notes: z.string().max(500).default(""),
        rir: z.string().trim().max(20).default(""),
      })).max(120),
    }),
    response: z.object({ id: z.string() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const planId = args.id ?? uuid();
      if (args.id) {
        await db.update(schema.trainingPlans)
          .set({ title: args.title, description: args.description, active: args.active ? 1 : 0, updatedAt: now() })
          .where(eq(schema.trainingPlans.id, planId));
        await db.delete(schema.planItems).where(eq(schema.planItems.planId, planId));
      } else {
        await db.insert(schema.trainingPlans).values({
          id: planId, clientId: args.clientId, title: args.title,
          description: args.description, active: args.active ? 1 : 0,
          createdAt: now(), updatedAt: now(),
        });
      }
      for (let i = 0; i < args.items.length; i++) {
        const item = args.items[i];
        if (!item) continue;
        await db.insert(schema.planItems).values({
          id: uuid(), planId, exerciseId: item.exerciseId,
          exerciseName: item.exerciseName, dayLabel: item.dayLabel,
          sets: item.sets, reps: item.reps, restSeconds: item.restSeconds,
          notes: item.notes, rir: item.rir, sortOrder: i,
        });
      }
      await notify(db, "client", args.clientId, "Plan de entrenamiento actualizado",
        `«${args.title}» ya está en tu área privada.`);
      ctx.invalidateQueries();
      return { id: planId };
    },
  }),

  deleteTrainingPlan: defineAction({
    description: "Elimina un plan de entrenamiento y sus ejercicios.",
    request: z.object({ token: z.string().min(10), id: z.string().min(1) }),
    response: okSchema,
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.planItems).where(eq(schema.planItems.planId, args.id));
      await db.delete(schema.trainingPlans).where(eq(schema.trainingPlans.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveNutritionPlan: defineAction({
    description: "Crea o edita el plan de nutrición de un cliente.",
    request: z.object({
      token: z.string().min(10), clientId: z.string().min(1),
      id: z.string().nullable().default(null),
      title: z.string().trim().min(2).max(160),
      guidelines: z.string().max(8000).default(""),
      meals: z.string().max(12000).default(""),
      calories: z.number().int().min(0).max(20000).nullable().default(null),
      proteinG: z.number().int().min(0).max(2000).nullable().default(null),
      carbsG: z.number().int().min(0).max(3000).nullable().default(null),
      fatG: z.number().int().min(0).max(2000).nullable().default(null),
      active: z.boolean().default(true),
    }),
    response: z.object({ id: z.string() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const id = args.id ?? uuid();
      if (args.id) {
        await db.update(schema.nutritionPlans)
          .set({ title: args.title, guidelines: args.guidelines, meals: args.meals, calories: args.calories, proteinG: args.proteinG, carbsG: args.carbsG, fatG: args.fatG, active: args.active ? 1 : 0, updatedAt: now() })
          .where(eq(schema.nutritionPlans.id, id));
      } else {
        await db.insert(schema.nutritionPlans).values({
          id, clientId: args.clientId, title: args.title,
          guidelines: args.guidelines, meals: args.meals, calories: args.calories,
          proteinG: args.proteinG, carbsG: args.carbsG, fatG: args.fatG,
          active: args.active ? 1 : 0, createdAt: now(), updatedAt: now(),
        });
      }
      await notify(db, "client", args.clientId, "Plan de nutrición actualizado",
        `«${args.title}» ya está en tu área privada.`);
      ctx.invalidateQueries();
      return { id };
    },
  }),

  deleteNutritionPlan: defineAction({
    description: "Elimina un plan de nutrición.",
    request: z.object({ token: z.string().min(10), id: z.string().min(1) }),
    response: okSchema,
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.nutritionPlans).where(eq(schema.nutritionPlans.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveCheckIn: defineAction({
    description: "Programa o actualiza una revisión de un cliente, incluida la respuesta de Oscar.",
    request: z.object({
      token: z.string().min(10), clientId: z.string().min(1),
      id: z.string().nullable().default(null),
      scheduledDate: z.string().max(20).default(""),
      status: z.enum(["pendiente", "completada", "cancelada"]).default("pendiente"),
      coachFeedback: z.string().max(6000).default(""),
    }),
    response: z.object({ id: z.string() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const id = args.id ?? uuid();
      if (args.id) {
        await db.update(schema.checkIns)
          .set({ scheduledDate: args.scheduledDate, status: args.status, coachFeedback: args.coachFeedback, updatedAt: now() })
          .where(eq(schema.checkIns.id, id));
      } else {
        await db.insert(schema.checkIns).values({
          id, clientId: args.clientId, scheduledDate: args.scheduledDate,
          status: args.status, clientNotes: "", coachFeedback: args.coachFeedback,
          createdAt: now(), updatedAt: now(),
        });
      }
      if (args.scheduledDate) {
        await db.update(schema.clients).set({ nextCheckIn: args.scheduledDate, updatedAt: now() })
          .where(eq(schema.clients.id, args.clientId));
      }
      if (args.coachFeedback.trim()) {
        await notify(db, "client", args.clientId, "Respuesta a tu revisión",
          "Oscar ha respondido a tu revisión. Entra en tu área privada para verla.");
      }
      ctx.invalidateQueries();
      return { id };
    },
  }),

  deleteCheckIn: defineAction({
    description: "Elimina una revisión.",
    request: z.object({ token: z.string().min(10), id: z.string().min(1) }),
    response: okSchema,
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.checkIns).where(eq(schema.checkIns.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  adminAddProgress: defineAction({
    description: "El administrador registra una medición de progreso para un cliente.",
    request: z.object({
      token: z.string().min(10), clientId: z.string().min(1),
      date: z.string().min(8).max(20),
      weightKg: z.number().min(20).max(400).nullable().default(null),
      waistCm: z.number().min(30).max(300).nullable().default(null),
      chestCm: z.number().min(30).max(300).nullable().default(null),
      armCm: z.number().min(10).max(150).nullable().default(null),
      thighCm: z.number().min(20).max(200).nullable().default(null),
      notes: z.string().max(1000).default(""),
    }),
    response: okSchema,
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.insert(schema.progressRecords).values({
        id: uuid(), clientId: args.clientId, date: args.date,
        weightKg: args.weightKg, waistCm: args.waistCm, chestCm: args.chestCm,
        armCm: args.armCm, thighCm: args.thighCm, notes: args.notes,
        createdAt: now(),
      });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteProgress: defineAction({
    description: "Elimina un registro de progreso (administrador o el propio cliente).",
    request: z.object({ token: z.string().min(10), id: z.string().min(1) }),
    response: okSchema,
    async handler(ctx, args) {
      const profile = await requireProfile(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const [row] = await db.select().from(schema.progressRecords)
        .where(eq(schema.progressRecords.id, args.id)).limit(1);
      if (!row) return { ok: true };
      if (profile.role !== "admin") {
        const { client } = await requireClient(ctx, args.token);
        if (row.clientId !== client.id) throw new Error("No puedes borrar registros de otro cliente.");
      }
      await db.delete(schema.progressRecords).where(eq(schema.progressRecords.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  listServicesAdmin: defineAction({
    description: "Lista todos los servicios, activos e inactivos, para el administrador.",
    request: tokenReq,
    response: z.object({ services: z.array(serviceSchema) }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      await seedIfEmpty(ctx);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.services)
        .orderBy(asc(schema.services.sortOrder));
      return { services: rows.map(serviceOut) };
    },
  }),

  saveService: defineAction({
    description: "Crea o edita un servicio configurable que aparece en la web y en el formulario.",
    request: z.object({
      token: z.string().min(10), id: z.string().nullable().default(null),
      name: z.string().trim().min(2).max(120),
      tagline: z.string().trim().max(160).default(""),
      description: z.string().max(3000).default(""),
      includes: z.string().max(3000).default(""),
      priceLabel: z.string().trim().max(80).default(""),
      priceEur: z.number().min(0).max(100000).default(0),
      durationMonths: z.number().int().min(0).max(60).default(0),
      active: z.boolean().default(true),
      sortOrder: z.number().int().min(0).max(999).default(0),
    }),
    response: z.object({ service: serviceSchema }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const fields = {
        name: args.name, tagline: args.tagline, description: args.description,
        includes: args.includes, priceLabel: args.priceLabel,
        priceEur: args.priceEur, durationMonths: args.durationMonths,
        active: args.active ? 1 : 0, sortOrder: args.sortOrder, updatedAt: now(),
      };
      const id = args.id ?? uuid();
      if (args.id) {
        await db.update(schema.services).set(fields).where(eq(schema.services.id, id));
      } else {
        await db.insert(schema.services).values({ id, ...fields, createdAt: now() });
      }
      const [row] = await db.select().from(schema.services)
        .where(eq(schema.services.id, id)).limit(1);
      if (!row) throw new Error("Servicio no encontrado.");
      ctx.invalidateQueries();
      return { service: serviceOut(row) };
    },
  }),

  deleteService: defineAction({
    description: "Elimina un servicio configurable.",
    request: z.object({ token: z.string().min(10), id: z.string().min(1) }),
    response: okSchema,
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.services).where(eq(schema.services.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  listExercises: defineAction({
    description: "Primeros ejercicios de la biblioteca para el administrador; para buscar en el catálogo completo usa searchExercises.",
    request: z.object({
      token: z.string().min(10),
      limit: z.number().int().min(1).max(500).default(100),
    }),
    response: z.object({ exercises: z.array(exerciseSchema) }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      await seedIfEmpty(ctx);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.exercises)
        .orderBy(asc(schema.exercises.muscleGroup), asc(schema.exercises.name))
        .limit(args.limit);
      return { exercises: rows.map(exerciseOut) };
    },
  }),

  searchExercises: defineAction({
    description: "Busca en la biblioteca completa de ejercicios (catálogo de 600 por grupo muscular más los propios) con filtros por grupo, equipamiento y nivel, paginación y contadores por grupo.",
    request: z.object({ token: z.string().min(10), ...exerciseSearchRequest }),
    response: exerciseSearchResponse,
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      await seedIfEmpty(ctx);
      return searchExerciseRows(ctx.db<typeof schema>(), args);
    },
  }),

  searchPublicExercises: defineAction({
    description: "Busca en la biblioteca pública de ejercicios de ON TRAINING con filtros por grupo muscular, equipamiento y nivel, y paginación.",
    request: z.object({ ...exerciseSearchRequest }),
    response: exerciseSearchResponse,
    async handler(ctx, args) {
      await seedIfEmpty(ctx);
      return searchExerciseRows(ctx.db<typeof schema>(), args);
    },
  }),

  saveExercise: defineAction({
    description: "Crea o edita un ejercicio de la biblioteca.",
    request: z.object({
      token: z.string().min(10), id: z.string().nullable().default(null),
      name: z.string().trim().min(2).max(160),
      muscleGroup: z.string().trim().max(60).default(""),
      equipment: z.string().trim().max(60).default(""),
      level: z.enum(["Principiante", "Intermedio", "Avanzado"]).default("Intermedio"),
      defaultSets: z.string().trim().max(20).default("3"),
      defaultReps: z.string().trim().max(40).default("8-12"),
      restSeconds: z.number().int().min(0).max(1800).default(90),
      instructions: z.string().max(3000).default(""),
    }),
    response: z.object({ exercise: exerciseSchema }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const fields = {
        name: args.name, muscleGroup: args.muscleGroup, equipment: args.equipment,
        level: args.level,
        searchText: normalizeSearch(
          `${args.name} ${args.muscleGroup} ${args.equipment} ${args.level}`,
        ),
        defaultSets: args.defaultSets, defaultReps: args.defaultReps,
        restSeconds: args.restSeconds, instructions: args.instructions, updatedAt: now(),
      };
      const id = args.id ?? uuid();
      if (args.id) {
        await db.update(schema.exercises).set(fields).where(eq(schema.exercises.id, id));
      } else {
        await db.insert(schema.exercises)
          .values({ id, ...fields, source: "propio", createdAt: now() });
      }
      const [row] = await db.select().from(schema.exercises)
        .where(eq(schema.exercises.id, id)).limit(1);
      if (!row) throw new Error("Ejercicio no encontrado.");
      ctx.invalidateQueries();
      return { exercise: exerciseOut(row) };
    },
  }),

  deleteExercise: defineAction({
    description: "Elimina un ejercicio de la biblioteca.",
    request: z.object({ token: z.string().min(10), id: z.string().min(1) }),
    response: okSchema,
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.exercises).where(eq(schema.exercises.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  listTestimonialsAdmin: defineAction({
    description: "Lista los testimonios en cualquier estado para el administrador.",
    request: tokenReq,
    response: z.object({ testimonials: z.array(testimonialSchema) }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.testimonials)
        .orderBy(asc(schema.testimonials.sortOrder), desc(schema.testimonials.createdAt));
      return { testimonials: rows.map(testimonialOut) };
    },
  }),

  saveTestimonial: defineAction({
    description: "Crea o edita un testimonio autorizado con estado borrador, aprobado o publicado.",
    request: z.object({
      token: z.string().min(10), id: z.string().nullable().default(null),
      author: z.string().trim().min(2).max(120),
      roleLabel: z.string().trim().max(120).default(""),
      text: z.string().trim().min(4).max(2000),
      status: z.enum(["borrador", "aprobado", "publicado"]).default("borrador"),
      sortOrder: z.number().int().min(0).max(999).default(0),
    }),
    response: z.object({ testimonial: testimonialSchema }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const fields = {
        author: args.author, roleLabel: args.roleLabel, text: args.text,
        status: args.status, sortOrder: args.sortOrder, updatedAt: now(),
      };
      const id = args.id ?? uuid();
      if (args.id) {
        await db.update(schema.testimonials).set(fields).where(eq(schema.testimonials.id, id));
      } else {
        await db.insert(schema.testimonials).values({ id, ...fields, createdAt: now() });
      }
      const [row] = await db.select().from(schema.testimonials)
        .where(eq(schema.testimonials.id, id)).limit(1);
      if (!row) throw new Error("Testimonio no encontrado.");
      ctx.invalidateQueries();
      return { testimonial: testimonialOut(row) };
    },
  }),

  deleteTestimonial: defineAction({
    description: "Elimina un testimonio.",
    request: z.object({ token: z.string().min(10), id: z.string().min(1) }),
    response: okSchema,
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.testimonials).where(eq(schema.testimonials.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveSiteContent: defineAction({
    description: "Guarda los textos editables de la web pública y los datos legales.",
    request: z.object({
      token: z.string().min(10),
      entries: z.record(z.string().max(60), z.string().max(12000)),
    }),
    response: z.object({ content: z.record(z.string(), z.string()) }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const allowed = new Set(Object.keys(DEFAULT_CONTENT));
      for (const [key, value] of Object.entries(args.entries)) {
        if (!allowed.has(key)) continue;
        const [existing] = await db.select({ key: schema.siteContent.key })
          .from(schema.siteContent).where(eq(schema.siteContent.key, key)).limit(1);
        if (existing) {
          await db.update(schema.siteContent).set({ value, updatedAt: now() })
            .where(eq(schema.siteContent.key, key));
        } else {
          await db.insert(schema.siteContent).values({ key, value, updatedAt: now() });
        }
      }
      ctx.invalidateQueries();
      return { content: await getContent(db) };
    },
  }),

  markNotificationsRead: defineAction({
    description: "Marca como leídas las notificaciones del administrador o del cliente de la sesión.",
    request: tokenReq,
    response: okSchema,
    async handler(ctx, args) {
      const profile = await requireProfile(ctx, args.token);
      const db = ctx.db<typeof schema>();
      if (profile.role === "admin") {
        await db.update(schema.notifications).set({ readAt: now() })
          .where(eq(schema.notifications.audience, "admin"));
      } else {
        const { client } = await requireClient(ctx, args.token);
        await db.update(schema.notifications).set({ readAt: now() })
          .where(and(
            eq(schema.notifications.audience, "client"),
            eq(schema.notifications.clientId, client.id),
          ));
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  clientDashboard: defineAction({
    description: "Área privada del cliente: solo sus propios datos (plan, nutrición, progreso, revisiones, sesiones y avisos).",
    request: tokenReq,
    response: z.object({
      client: clientSchema, bundle: bundleSchema,
      notifications: z.array(notificationSchema),
      service: serviceSchema.nullable(), iban: z.string(),
    }),
    async handler(ctx, args) {
      const { client } = await requireClient(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const notifications = await db.select().from(schema.notifications)
        .where(and(
          eq(schema.notifications.audience, "client"),
          eq(schema.notifications.clientId, client.id),
        ))
        .orderBy(desc(schema.notifications.createdAt)).limit(30);
      const svc = client.serviceId
        ? (await db.select().from(schema.services)
            .where(eq(schema.services.id, client.serviceId)).limit(1))[0]
        : undefined;
      const content = await getContent(db);
      return {
        client: clientOut(client),
        bundle: await clientBundle(ctx, db, client.id),
        notifications: notifications.map(notificationOut),
        service: svc ? serviceOut(svc) : null,
        iban: content.iban ?? "",
      };
    },
  }),

  logWorkout: defineAction({
    description: "El cliente registra una sesión de entrenamiento realizada.",
    request: z.object({
      token: z.string().min(10),
      title: z.string().trim().min(2).max(160),
      date: z.string().min(8).max(20),
      durationMin: z.number().int().min(1).max(600).nullable().default(null),
      notes: z.string().max(2000).default(""),
      planId: z.string().nullable().default(null),
    }),
    response: okSchema,
    async handler(ctx, args) {
      const { client } = await requireClient(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.insert(schema.workoutSessions).values({
        id: uuid(), clientId: client.id, planId: args.planId, title: args.title,
        date: args.date, durationMin: args.durationMin, notes: args.notes,
        createdAt: now(),
      });
      await notify(db, "admin", client.id, "Sesión registrada",
        `${client.fullName} ha registrado «${args.title}» (${args.date}).`);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteWorkout: defineAction({
    description: "El cliente elimina una sesión propia registrada por error.",
    request: z.object({ token: z.string().min(10), id: z.string().min(1) }),
    response: okSchema,
    async handler(ctx, args) {
      const { client } = await requireClient(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.workoutSessions).where(and(
        eq(schema.workoutSessions.id, args.id),
        eq(schema.workoutSessions.clientId, client.id),
      ));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  addProgress: defineAction({
    description: "El cliente registra su peso, cintura y notas de progreso.",
    request: z.object({
      token: z.string().min(10),
      date: z.string().min(8).max(20),
      weightKg: z.number().min(20).max(400).nullable().default(null),
      waistCm: z.number().min(30).max(300).nullable().default(null),
      chestCm: z.number().min(30).max(300).nullable().default(null),
      armCm: z.number().min(10).max(150).nullable().default(null),
      thighCm: z.number().min(20).max(200).nullable().default(null),
      photoBase64: z.string().max(6000000).default(""),
      photoMime: z.string().max(40).default(""),
      notes: z.string().max(1000).default(""),
    }),
    response: okSchema,
    async handler(ctx, args) {
      const { client } = await requireClient(ctx, args.token);
      if (args.weightKg === null && args.waistCm === null && !args.notes.trim()) {
        throw new Error("Escribe al menos el peso, la cintura o una nota.");
      }
      const db = ctx.db<typeof schema>();
      let photoBlobKey: string | null = null;
      if (args.photoBase64) {
        photoBlobKey = await storePhoto(ctx, client.id, args.photoBase64, args.photoMime);
      }
      await db.insert(schema.progressRecords).values({
        id: uuid(), clientId: client.id, date: args.date,
        weightKg: args.weightKg, waistCm: args.waistCm, chestCm: args.chestCm,
        armCm: args.armCm, thighCm: args.thighCm, photoBlobKey, notes: args.notes,
        createdAt: now(),
      });
      await notify(db, "admin", client.id, "Nuevo registro de progreso",
        `${client.fullName} ha registrado su progreso del ${args.date}.`);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  submitCheckIn: defineAction({
    description: "El cliente envía su revisión: completa la pendiente indicada o crea una nueva para que Oscar responda.",
    request: z.object({
      token: z.string().min(10),
      checkInId: z.string().nullable().default(null),
      notes: z.string().trim().min(2, "Cuéntale a Oscar cómo ha ido la semana.").max(6000),
      photoBase64: z.string().max(6000000).default(""),
      photoMime: z.string().max(40).default(""),
    }),
    response: okSchema,
    async handler(ctx, args) {
      const { client } = await requireClient(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const photoBlobKey = args.photoBase64
        ? await storePhoto(ctx, client.id, args.photoBase64, args.photoMime)
        : null;
      if (args.checkInId) {
        const [row] = await db.select().from(schema.checkIns)
          .where(and(eq(schema.checkIns.id, args.checkInId), eq(schema.checkIns.clientId, client.id)))
          .limit(1);
        if (!row) throw new Error("Revisión no encontrada.");
        await db.update(schema.checkIns)
          .set({ clientNotes: args.notes, status: "completada", photoBlobKey, updatedAt: now() })
          .where(eq(schema.checkIns.id, row.id));
      } else {
        await db.insert(schema.checkIns).values({
          id: uuid(), clientId: client.id,
          scheduledDate: new Date().toISOString().slice(0, 10),
          status: "completada", clientNotes: args.notes, coachFeedback: "", photoBlobKey,
          createdAt: now(), updatedAt: now(),
        });
      }
      await notify(db, "admin", client.id, "Revisión enviada",
        `${client.fullName} ha enviado su revisión. Pendiente de tu respuesta.`);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  updateProfile: defineAction({
    description: "Actualiza el nombre y teléfono del perfil de la sesión.",
    request: z.object({
      token: z.string().min(10),
      fullName: z.string().trim().min(2).max(120),
      phone: z.string().trim().max(30).default(""),
    }),
    response: z.object({ profile: profileSchema }),
    async handler(ctx, args) {
      const profile = await requireProfile(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.update(schema.profiles)
        .set({ fullName: args.fullName, phone: args.phone, updatedAt: now() })
        .where(eq(schema.profiles.id, profile.id));
      if (profile.role === "client") {
        await db.update(schema.clients)
          .set({ fullName: args.fullName, phone: args.phone, updatedAt: now() })
          .where(eq(schema.clients.profileId, profile.id));
      }
      ctx.invalidateQueries();
      return {
        profile: {
          id: profile.id, email: profile.email, fullName: args.fullName,
          phone: args.phone, role: profile.role,
        },
      };
    },
  }),

  savePayment: defineAction({
    description: "Registra un pago manual de un cliente (transferencia o efectivo) y marca su plan como pagado con su periodo cubierto.",
    request: z.object({
      token: z.string().min(10), clientId: z.string().min(1),
      amountEur: z.number().min(0.01).max(100000),
      method: z.enum(["transferencia", "efectivo", "otro"]).default("transferencia"),
      paidDate: z.string().min(8).max(20),
      periodStart: z.string().max(20).default(""),
      periodEnd: z.string().max(20).default(""),
      notes: z.string().max(1000).default(""),
    }),
    response: z.object({ payment: paymentSchema }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const [client] = await db.select().from(schema.clients)
        .where(eq(schema.clients.id, args.clientId)).limit(1);
      if (!client) throw new Error("Cliente no encontrado.");
      const row = {
        id: uuid(), clientId: args.clientId, amountEur: args.amountEur,
        method: args.method, paidDate: args.paidDate,
        periodStart: args.periodStart, periodEnd: args.periodEnd,
        notes: args.notes, createdAt: now(),
      };
      await db.insert(schema.payments).values(row);
      await db.update(schema.clients).set({
        paymentStatus: "pagado", paymentMethod: args.method,
        ...(args.periodEnd ? { endDate: args.periodEnd } : {}),
        updatedAt: now(),
      }).where(eq(schema.clients.id, args.clientId));
      await notify(db, "client", args.clientId, "Pago registrado",
        `Oscar ha registrado tu pago de ${args.amountEur} € (${args.method}). ¡Gracias!`);
      ctx.invalidateQueries();
      return { payment: paymentOut(row) };
    },
  }),

  deletePayment: defineAction({
    description: "Elimina un pago registrado por error.",
    request: z.object({ token: z.string().min(10), id: z.string().min(1) }),
    response: okSchema,
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.payments).where(eq(schema.payments.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  sendMessage: defineAction({
    description: "Envía un mensaje dentro de la plataforma: el cliente a Oscar o Oscar a un cliente.",
    request: z.object({
      token: z.string().min(10),
      clientId: z.string().nullable().default(null),
      body: z.string().trim().min(1, "Escribe un mensaje.").max(4000),
    }),
    response: okSchema,
    async handler(ctx, args) {
      const profile = await requireProfile(ctx, args.token);
      const db = ctx.db<typeof schema>();
      let clientId: string;
      let sender: "admin" | "client";
      if (profile.role === "admin") {
        if (!args.clientId) throw new Error("Elige el cliente destinatario.");
        clientId = args.clientId; sender = "admin";
      } else {
        const { client } = await requireClient(ctx, args.token);
        clientId = client.id; sender = "client";
      }
      await db.insert(schema.messages).values({
        id: uuid(), clientId, sender, body: args.body, createdAt: now(),
      });
      if (sender === "client") {
        await notify(db, "admin", clientId, "Mensaje de un cliente",
          `${profile.fullName}: ${args.body.slice(0, 140)}`);
      } else {
        await notify(db, "client", clientId, "Mensaje de Oscar", args.body.slice(0, 140));
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  logNutritionDay: defineAction({
    description: "El cliente registra su cumplimiento diario de nutrición (1 a 5) con notas.",
    request: z.object({
      token: z.string().min(10), date: z.string().min(8).max(20),
      compliance: z.number().int().min(1).max(5),
      notes: z.string().max(1000).default(""),
    }),
    response: okSchema,
    async handler(ctx, args) {
      const { client } = await requireClient(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const [existing] = await db.select().from(schema.nutritionLogs)
        .where(and(eq(schema.nutritionLogs.clientId, client.id), eq(schema.nutritionLogs.date, args.date)))
        .limit(1);
      if (existing) {
        await db.update(schema.nutritionLogs)
          .set({ compliance: args.compliance, notes: args.notes })
          .where(eq(schema.nutritionLogs.id, existing.id));
      } else {
        await db.insert(schema.nutritionLogs).values({
          id: uuid(), clientId: client.id, date: args.date,
          compliance: args.compliance, notes: args.notes, createdAt: now(),
        });
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  logExerciseSet: defineAction({
    description: "El cliente registra una serie real (ejercicio, peso, repeticiones y RPE) para ver su progresión y 1RM estimado.",
    request: z.object({
      token: z.string().min(10),
      exerciseName: z.string().trim().min(2).max(160),
      date: z.string().min(8).max(20),
      weightKg: z.number().min(0).max(1000).nullable().default(null),
      reps: z.number().int().min(1).max(200).nullable().default(null),
      rpe: z.number().min(1).max(10).nullable().default(null),
      notes: z.string().max(500).default(""),
    }),
    response: okSchema,
    async handler(ctx, args) {
      const { client } = await requireClient(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.insert(schema.exerciseLogs).values({
        id: uuid(), clientId: client.id, exerciseName: args.exerciseName,
        date: args.date, weightKg: args.weightKg, reps: args.reps,
        rpe: args.rpe, notes: args.notes, createdAt: now(),
      });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteExerciseLog: defineAction({
    description: "El cliente elimina un registro de serie propio.",
    request: z.object({ token: z.string().min(10), id: z.string().min(1) }),
    response: okSchema,
    async handler(ctx, args) {
      const { client } = await requireClient(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.exerciseLogs).where(and(
        eq(schema.exerciseLogs.id, args.id),
        eq(schema.exerciseLogs.clientId, client.id),
      ));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  listTemplates: defineAction({
    description: "Lista las plantillas de plan reutilizables del administrador.",
    request: tokenReq,
    response: z.object({
      templates: z.array(z.object({
        id: z.string(), title: z.string(), description: z.string(),
        itemCount: z.number(),
      })),
    }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.planTemplates)
        .orderBy(desc(schema.planTemplates.createdAt));
      return {
        templates: rows.map((r) => {
          let count = 0;
          try { count = (JSON.parse(r.itemsJson) as unknown[]).length; } catch { count = 0; }
          return { id: r.id, title: r.title, description: r.description, itemCount: count };
        }),
      };
    },
  }),

  saveTemplateFromPlan: defineAction({
    description: "Guarda un plan de entrenamiento existente como plantilla reutilizable.",
    request: z.object({ token: z.string().min(10), planId: z.string().min(1) }),
    response: okSchema,
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const [plan] = await db.select().from(schema.trainingPlans)
        .where(eq(schema.trainingPlans.id, args.planId)).limit(1);
      if (!plan) throw new Error("Plan no encontrado.");
      const items = await db.select().from(schema.planItems)
        .where(eq(schema.planItems.planId, plan.id))
        .orderBy(asc(schema.planItems.sortOrder));
      await db.insert(schema.planTemplates).values({
        id: uuid(), title: plan.title, description: plan.description,
        itemsJson: JSON.stringify(items.map((i) => ({
          exerciseId: i.exerciseId, exerciseName: i.exerciseName,
          dayLabel: i.dayLabel, sets: i.sets, reps: i.reps,
          restSeconds: i.restSeconds, notes: i.notes, rir: i.rir,
        }))),
        createdAt: now(), updatedAt: now(),
      });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  applyTemplate: defineAction({
    description: "Crea un plan para un cliente a partir de una plantilla guardada.",
    request: z.object({
      token: z.string().min(10), templateId: z.string().min(1), clientId: z.string().min(1),
    }),
    response: z.object({ id: z.string() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const [tpl] = await db.select().from(schema.planTemplates)
        .where(eq(schema.planTemplates.id, args.templateId)).limit(1);
      if (!tpl) throw new Error("Plantilla no encontrada.");
      const planId = uuid();
      await db.insert(schema.trainingPlans).values({
        id: planId, clientId: args.clientId, title: tpl.title,
        description: tpl.description, active: 1, createdAt: now(), updatedAt: now(),
      });
      type TplItem = {
        exerciseId: string | null; exerciseName: string; dayLabel: string;
        sets: string; reps: string; restSeconds: number; notes: string; rir?: string;
      };
      let items: TplItem[] = [];
      try { items = JSON.parse(tpl.itemsJson) as TplItem[]; } catch { items = []; }
      for (let i = 0; i < items.length; i++) {
        const item = items[i]; if (!item) continue;
        await db.insert(schema.planItems).values({
          id: uuid(), planId, exerciseId: item.exerciseId ?? null,
          exerciseName: item.exerciseName, dayLabel: item.dayLabel,
          sets: item.sets, reps: item.reps, restSeconds: item.restSeconds,
          notes: item.notes, rir: item.rir ?? "", sortOrder: i,
        });
      }
      await notify(db, "client", args.clientId, "Nuevo plan de entrenamiento",
        `«${tpl.title}» ya está en tu área privada.`);
      ctx.invalidateQueries();
      return { id: planId };
    },
  }),

  deleteTemplate: defineAction({
    description: "Elimina una plantilla de plan.",
    request: z.object({ token: z.string().min(10), id: z.string().min(1) }),
    response: okSchema,
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.planTemplates).where(eq(schema.planTemplates.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  searchBaseExercises: defineAction({
    description: "Lista los ejercicios base curados con ficha rica (músculos, articulaciones, técnica, errores y alternativas), con búsqueda, filtros y paginación; los conteos distinguen bases de variantes.",
    request: z.object({
      query: z.string().max(120).default(""),
      muscleGroup: z.string().max(80).default(""),
      level: z.string().max(40).default(""),
      featuredOnly: z.boolean().default(false),
      limit: z.number().int().min(1).max(60).default(24),
      offset: z.number().int().min(0).max(10000).default(0),
    }),
    response: z.object({
      bases: z.array(baseExerciseSchema),
      total: z.number(),
      library: exerciseLibrarySchema,
    }),
    async handler(ctx, args) {
      await seedIfEmpty(ctx);
      const db = ctx.db<typeof schema>();
      const terms = normalizeSearch(args.query).split(/\s+/).filter(Boolean);
      const filtered = listBaseExercises().filter((b) => {
        if (args.muscleGroup && b.muscleGroup !== args.muscleGroup) return false;
        if (args.level && b.level !== args.level) return false;
        if (args.featuredOnly && !b.featured) return false;
        const haystack = normalizeSearch(
          `${b.name} ${b.muscleGroup} ${b.equipmentOptions.join(" ")} ${b.primaryMuscles}`,
        );
        return terms.every((t) => haystack.includes(t));
      });
      return {
        bases: filtered.slice(args.offset, args.offset + args.limit),
        total: filtered.length,
        library: await exerciseLibrary(db),
      };
    },
  }),

  getBaseExercise: defineAction({
    description: "Devuelve la ficha completa de un ejercicio base y una muestra de sus variantes de equipamiento/ejecución en la biblioteca.",
    request: z.object({ id: z.string().min(1).max(200) }),
    response: z.object({
      base: baseExerciseSchema,
      variants: z.array(exerciseSchema),
      variantTotal: z.number(),
    }),
    async handler(ctx, args) {
      await seedIfEmpty(ctx);
      const base = listBaseExercises().find((b) => b.id === args.id);
      if (!base) throw new Error("Ejercicio base no encontrado.");
      const db = ctx.db<typeof schema>();
      const found = await searchExerciseRows(db, {
        query: base.name, muscleGroup: base.muscleGroup,
        equipment: "", level: "", limit: 24, offset: 0,
      });
      return { base, variants: found.exercises, variantTotal: found.total };
    },
  }),

  deleteClient: defineAction({
    description: "Elimina por completo un cliente y todo lo suyo: cuenta de acceso, planes, nutrición, sesiones, progreso, fotos, check-ins, mensajes, pagos y notificaciones.",
    request: z.object({ token: z.string().min(10), clientId: z.string().min(1) }),
    response: okSchema,
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const [client] = await db.select().from(schema.clients)
        .where(eq(schema.clients.id, args.clientId)).limit(1);
      if (!client) throw new Error("Cliente no encontrado.");
      await deleteClientCascade(ctx, db, client);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  createTestRequest: defineAction({
    description: "Modo prueba: crea una solicitud etiquetada TEST para ensayar la conversión a cliente. Solo genera registros y notificaciones internas; nunca envía email, WhatsApp ni Instagram.",
    request: tokenReq,
    response: z.object({ id: z.string(), code: z.string(), email: z.string() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      await seedIfEmpty(ctx);
      const db = ctx.db<typeof schema>();
      const stamp = Date.now().toString(36);
      const email = `test-${stamp}@ontraining.test`;
      const [svc] = await db.select().from(schema.services)
        .where(eq(schema.services.active, 1)).orderBy(asc(schema.services.sortOrder)).limit(1);
      const code = `OT-${new Date().getFullYear()}-TEST${stamp.slice(-4).toUpperCase()}`;
      const id = uuid();
      await db.insert(schema.consultationRequests).values({
        id, code, fullName: "TEST Cliente de prueba", email, phone: "",
        age: 30, goal: "Ganar masa muscular", experience: "6 meses – 2 años",
        availability: "4 días por semana", place: "Gimnasio completo",
        serviceId: svc?.id ?? null, serviceName: svc?.name ?? "",
        extra: "Solicitud de prueba TEST: elimínala con «Limpiar datos TEST».",
        health: "Sin lesiones (dato de prueba).",
        status: "nueva", adminNotes: "TEST", isTest: 1,
        createdAt: now(), updatedAt: now(),
      });
      await notify(db, "admin", null, `TEST · Nueva solicitud ${code}`,
        "Solicitud de prueba interna. No se ha enviado ningún mensaje externo.");
      ctx.invalidateQueries();
      return { id, code, email };
    },
  }),

  createTestScenario: defineAction({
    description: "Modo prueba: crea el escenario TEST completo (solicitud aceptada, cliente con cuenta, pago manual, plan, nutrición, sesión, progreso, check-in y mensaje), todo etiquetado TEST y eliminable de una vez. Sin envíos externos.",
    request: z.object({
      token: z.string().min(10),
      password: z.string().min(8, "La contraseña del cliente TEST debe tener al menos 8 caracteres.").max(200),
    }),
    response: z.object({
      clientId: z.string(), email: z.string(), code: z.string(),
    }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      await seedIfEmpty(ctx);
      const db = ctx.db<typeof schema>();
      const existing = await db.select({ id: schema.clients.id }).from(schema.clients)
        .where(eq(schema.clients.isTest, 1)).limit(1);
      if (existing.length) {
        throw new Error("Ya existe un cliente TEST. Límpialo antes de crear otro escenario.");
      }
      const stamp = Date.now().toString(36);
      const email = `test-${stamp}@ontraining.test`;
      const [svc] = await db.select().from(schema.services)
        .where(eq(schema.services.active, 1)).orderBy(asc(schema.services.sortOrder)).limit(1);
      const today = new Date().toISOString().slice(0, 10);
      const end = new Date(); end.setMonth(end.getMonth() + (svc?.durationMonths || 1));
      const endDate = end.toISOString().slice(0, 10);
      const code = `OT-${new Date().getFullYear()}-TEST${stamp.slice(-4).toUpperCase()}`;
      await db.insert(schema.consultationRequests).values({
        id: uuid(), code, fullName: "TEST Cliente de prueba", email, phone: "",
        age: 30, goal: "Ganar masa muscular", experience: "6 meses – 2 años",
        availability: "4 días por semana", place: "Gimnasio completo",
        serviceId: svc?.id ?? null, serviceName: svc?.name ?? "",
        extra: "Escenario de prueba TEST.", health: "Sin lesiones (dato de prueba).",
        status: "aceptada", adminNotes: "TEST", isTest: 1,
        createdAt: now(), updatedAt: now(),
      });
      const salt = randomHex(16);
      const profileId = uuid();
      await db.insert(schema.profiles).values({
        id: profileId, email,
        passwordHash: await hashPassword(args.password, salt), passwordSalt: salt,
        role: "client", fullName: "TEST Cliente de prueba", phone: "",
        active: 1, isTest: 1, createdAt: now(), updatedAt: now(),
      });
      const clientId = uuid();
      await db.insert(schema.clients).values({
        id: clientId, profileId, fullName: "TEST Cliente de prueba", email,
        phone: "", goal: "Ganar masa muscular (TEST)", status: "activo",
        serviceId: svc?.id ?? null, startDate: today, nextCheckIn: today,
        notes: "Cliente de prueba TEST: elimínalo con «Limpiar datos TEST».",
        moduleTraining: 1, moduleNutrition: 1, endDate,
        paymentStatus: "pagado", paymentMethod: "transferencia", isTest: 1,
        createdAt: now(), updatedAt: now(),
      });
      await db.insert(schema.payments).values({
        id: uuid(), clientId, amountEur: svc?.priceEur || 70,
        method: "transferencia", paidDate: today, periodStart: today,
        periodEnd: endDate, notes: "Pago de prueba TEST.", createdAt: now(),
      });
      const planId = uuid();
      await db.insert(schema.trainingPlans).values({
        id: planId, clientId, title: "TEST · Plan de prueba",
        description: "Plan de ejemplo para verificar el flujo. No es un plan real de ningún cliente.",
        active: 1, createdAt: now(), updatedAt: now(),
      });
      const testItems = [
        ["Día 1 · Empuje", "Press de banca con barra", "4", "6-8", "2"],
        ["Día 1 · Empuje", "Press inclinado con mancuernas", "3", "8-12", "2"],
        ["Día 2 · Pierna", "Sentadilla con barra", "4", "6-8", "2"],
        ["Día 2 · Pierna", "Peso muerto rumano con barra", "3", "8-10", "2"],
        ["Día 3 · Tirón", "Jalón al pecho en polea", "4", "8-12", "1"],
        ["Día 3 · Tirón", "Remo Gironda en polea", "3", "10-12", "1"],
      ] as const;
      for (let i = 0; i < testItems.length; i++) {
        const item = testItems[i]; if (!item) continue;
        await db.insert(schema.planItems).values({
          id: uuid(), planId, exerciseId: null, exerciseName: item[1],
          dayLabel: item[0], sets: item[2], reps: item[3], restSeconds: 90,
          notes: "TEST", rir: item[4], sortOrder: i,
        });
      }
      await db.insert(schema.nutritionPlans).values({
        id: uuid(), clientId, title: "TEST · Nutrición de prueba",
        guidelines: "Pautas de ejemplo para verificar el flujo.",
        meals: "Comida 1: ejemplo TEST.\nComida 2: ejemplo TEST.",
        calories: 2800, proteinG: 180, carbsG: 320, fatG: 80,
        active: 1, createdAt: now(), updatedAt: now(),
      });
      await db.insert(schema.workoutSessions).values({
        id: uuid(), clientId, planId, title: "TEST · Día 1 · Empuje",
        date: today, durationMin: 60, notes: "Sesión de prueba TEST.", createdAt: now(),
      });
      await db.insert(schema.exerciseLogs).values({
        id: uuid(), clientId, exerciseName: "Press de banca con barra",
        date: today, weightKg: 80, reps: 8, rpe: 8, notes: "TEST", createdAt: now(),
      });
      await db.insert(schema.progressRecords).values({
        id: uuid(), clientId, date: today, weightKg: 80, waistCm: 84,
        notes: "Progreso de prueba TEST.", createdAt: now(),
      });
      await db.insert(schema.checkIns).values({
        id: uuid(), clientId, scheduledDate: today, status: "pendiente",
        clientNotes: "Check-in de prueba TEST: sensaciones buenas.",
        coachFeedback: "", createdAt: now(), updatedAt: now(),
      });
      await db.insert(schema.messages).values({
        id: uuid(), clientId, sender: "client",
        body: "Mensaje de prueba TEST dentro de la plataforma.", createdAt: now(),
      });
      await db.insert(schema.nutritionLogs).values({
        id: uuid(), clientId, date: today, compliance: 4,
        notes: "TEST", createdAt: now(),
      });
      await notify(db, "admin", clientId, "TEST · Escenario de prueba creado",
        "Cliente TEST listo para verificar el flujo. Solo notificaciones internas.");
      await notify(db, "client", clientId, "TEST · Bienvenido/a a ON TRAINING",
        "Área privada de prueba: plan, nutrición y revisiones de ejemplo etiquetados TEST.");
      ctx.invalidateQueries();
      return { clientId, email, code };
    },
  }),

  cleanupTestData: defineAction({
    description: "Elimina todos los datos de prueba TEST: clientes y cuentas, solicitudes, pagos, planes, sesiones, progreso, check-ins, mensajes y notificaciones asociadas.",
    request: tokenReq,
    response: z.object({ clientsDeleted: z.number(), requestsDeleted: z.number() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const testClients = await db.select().from(schema.clients)
        .where(eq(schema.clients.isTest, 1));
      for (const client of testClients) {
        await deleteClientCascade(ctx, db, client);
      }
      const testRequests = await db.select({ id: schema.consultationRequests.id })
        .from(schema.consultationRequests)
        .where(eq(schema.consultationRequests.isTest, 1));
      await db.delete(schema.consultationRequests)
        .where(eq(schema.consultationRequests.isTest, 1));
      const adminNotes = await db.select().from(schema.notifications)
        .where(eq(schema.notifications.audience, "admin"));
      for (const n of adminNotes) {
        if (n.title.startsWith("TEST")) {
          await db.delete(schema.notifications).where(eq(schema.notifications.id, n.id));
        }
      }
      ctx.invalidateQueries();
      return { clientsDeleted: testClients.length, requestsDeleted: testRequests.length };
    },
  }),

  createAdminTransfer: defineAction({
    description: "Genera un código de traspaso de administrador de un solo uso (válido 7 días) tras verificar la contraseña actual; Oscar lo canjea poniendo su propio email y contraseña, sin que nadie vea contraseñas ajenas.",
    request: z.object({
      token: z.string().min(10),
      currentPassword: z.string().min(1).max(200),
    }),
    response: z.object({ code: z.string(), expiresAt: z.string() }),
    async handler(ctx, args) {
      const admin = await requireAdmin(ctx, args.token);
      const hash = await hashPassword(args.currentPassword, admin.passwordSalt);
      if (!timingSafeEqual(hash, admin.passwordHash)) {
        throw new Error("La contraseña actual no es correcta.");
      }
      const db = ctx.db<typeof schema>();
      const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
      const bytes = new Uint8Array(10);
      crypto.getRandomValues(bytes);
      const raw = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
      const code = `${raw.slice(0, 5)}-${raw.slice(5)}`;
      const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000);
      await db.insert(schema.adminTransfers).values({
        id: uuid(), codeHash: await sha256(code.replace("-", "")),
        expiresAt, used: 0, createdAt: now(),
      });
      return { code, expiresAt: expiresAt.toISOString() };
    },
  }),

  redeemAdminTransfer: defineAction({
    description: "Canjea el código de traspaso: sustituye la cuenta de administrador por la de Oscar con el email y la contraseña que él mismo elige, e invalida las sesiones anteriores.",
    request: z.object({
      code: z.string().trim().min(6).max(30),
      fullName: z.string().trim().min(2).max(120),
      email: z.string().trim().email().max(160),
      password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres.").max(200),
    }),
    response: z.object({ token: z.string(), profile: profileSchema }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const codeHash = await sha256(args.code.toUpperCase().replace(/[^A-Z0-9]/g, ""));
      const transfers = await db.select().from(schema.adminTransfers)
        .where(eq(schema.adminTransfers.used, 0))
        .orderBy(desc(schema.adminTransfers.createdAt)).limit(10);
      const match = transfers.find(
        (t) => timingSafeEqual(t.codeHash, codeHash) && t.expiresAt.getTime() > Date.now(),
      );
      if (!match) throw new Error("Código de traspaso no válido o caducado.");
      const [admin] = await db.select().from(schema.profiles)
        .where(eq(schema.profiles.role, "admin")).limit(1);
      if (!admin) throw new Error("Todavía no existe cuenta de administrador.");
      const email = args.email.toLowerCase();
      const [clash] = await db.select({ id: schema.profiles.id }).from(schema.profiles)
        .where(eq(schema.profiles.email, email)).limit(1);
      if (clash && clash.id !== admin.id) {
        throw new Error("Ese email ya pertenece a otra cuenta.");
      }
      const salt = randomHex(16);
      await db.update(schema.profiles).set({
        fullName: args.fullName, email, passwordSalt: salt,
        passwordHash: await hashPassword(args.password, salt),
        active: 1, isTest: 0, updatedAt: now(),
      }).where(eq(schema.profiles.id, admin.id));
      await db.update(schema.adminTransfers).set({ used: 1 })
        .where(eq(schema.adminTransfers.id, match.id));
      await db.delete(schema.sessions).where(eq(schema.sessions.profileId, admin.id));
      const token = await createSession(db, admin.id);
      ctx.invalidateQueries();
      return {
        token,
        profile: {
          id: admin.id, email, fullName: args.fullName,
          phone: admin.phone, role: "admin" as const,
        },
      };
    },
  }),

  getSiteContentAdmin: defineAction({
    description: "Devuelve todos los textos editables incluido el IBAN, solo para el administrador.",
    request: tokenReq,
    response: z.object({ content: z.record(z.string(), z.string()) }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      await seedIfEmpty(ctx);
      return { content: await getContent(ctx.db<typeof schema>()) };
    },
  }),
} satisfies ActionsModule;
