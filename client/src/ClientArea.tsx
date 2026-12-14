import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
Bell, CalendarCheck, Check, Dumbbell, KeyRound, LineChart, LogIn,
Salad, Send, Trash2, UserRound, Wallet,
} from "lucide-react";
import { api } from "./api";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import { fileToBase64 } from "@hatch/space-sdk/client";
import type { Actions } from "../../server/src/actions";
import logo from "./assets/logo.png";
import {
Empty, ErrorBox, Field, Loading, OkBox, PAYMENT_STATUS, Paragraphs, SectionHead,
StatusPill, daysUntil, errText, fmtDate, fmtDateTime, fmtEur, fmtNum, todayISO,
type Bundle, type Plan, type Profile,
} from "./ui";
import type { Go } from "./Public";

const FIELDS = actionFields<typeof Actions>();

export function AuthScreen({
  needsSetup, onSession, go,
}: {
  needsSetup: boolean;
  onSession: (token: string, profile: Profile) => void;
  go: Go;
}) {
  const [mode, setMode] = useState<"login" | "setup" | "forgot" | "reset" | "transfer">(
    needsSetup ? "setup" : "login",
  );
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({
    fullName: "Oscar", email: "", password: "", code: "", newPassword: "",
  });
  const set = (p: Partial<typeof form>) => setForm((f) => ({ ...f, ...p }));

  const login = useMutation({
    mutationFn: () => api.login({ email: form.email.trim(), password: form.password }),
    onSuccess: (d) => onSession(d.token, d.profile),
    onError: (e) => setError(errText(e)),
  });
  const setup = useMutation({
    mutationFn: () =>
      api.setupAdmin({
        fullName: form.fullName.trim(), email: form.email.trim(), password: form.password,
      }),
    onSuccess: (d) => onSession(d.token, d.profile),
    onError: (e) => setError(errText(e)),
  });
  const forgot = useMutation({
    mutationFn: () => api.requestPasswordReset({ email: form.email.trim() }),
    onSuccess: (d) => { setNotice(d.message); setMode("reset"); },
    onError: (e) => setError(errText(e)),
  });
  const reset = useMutation({
    mutationFn: () =>
      api.resetPassword({
        email: form.email.trim(), code: form.code.trim(), newPassword: form.newPassword,
      }),
    onSuccess: () => {
      setNotice("Contraseña restablecida. Ya puedes iniciar sesión.");
      setMode("login");
    },
    onError: (e) => setError(errText(e)),
  });
  const transfer = useMutation({
    mutationFn: () => api.redeemAdminTransfer({
      code: form.code.trim(), fullName: form.fullName.trim(),
      email: form.email.trim(), password: form.password,
    }),
    onSuccess: (d) => onSession(d.token, d.profile),
    onError: (e) => setError(errText(e)),
  });
  const busy = login.isPending || setup.isPending || forgot.isPending || reset.isPending || transfer.isPending;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (mode === "login") login.mutate();
    else if (mode === "setup") setup.mutate();
    else if (mode === "forgot") forgot.mutate();
    else if (mode === "transfer") transfer.mutate();
    else reset.mutate();
  };

  return (
    <section className="mx-auto max-w-md px-4 py-12">
      <img src={logo} alt="ON TRAINING" className="mx-auto w-64" />
      <div className="card slash mt-8 p-6 sm:p-8">
        <h1 className="font-display text-2xl font-black uppercase italic">
          {mode === "setup" && "Configuración inicial"}
          {mode === "login" && "Área privada"}
          {mode === "forgot" && "Recuperar contraseña"}
          {mode === "reset" && "Nueva contraseña"}
          {mode === "transfer" && "Traspaso a Oscar"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
          {mode === "setup" &&
            "Crea la cuenta de administrador de Oscar. Hazlo ahora, antes de compartir la web: esta pantalla desaparece en cuanto exista el administrador."}
          {mode === "login" &&
            "Clientes y administrador: entra con el email y la contraseña de tu cuenta ON TRAINING."}
          {mode === "forgot" &&
            "Escribe tu email y Oscar recibirá un código de recuperación para pasártelo."}
          {mode === "reset" && "Introduce el código que te ha pasado Oscar y tu nueva contraseña."}
          {mode === "transfer" &&
            "Introduce el código de traspaso y crea tu cuenta de administrador con tu email y tu propia contraseña. La cuenta anterior dejará de funcionar."}
        </p>
        <form className="mt-6 space-y-4" onSubmit={submit}>
          {mode === "setup" || mode === "transfer" ? (
            <Field label={mode === "transfer" ? "Tu nombre (Oscar)" : "Nombre del administrador"}>
              <input {...FIELDS.setupAdmin.fullName} className="input" value={form.fullName} autoComplete="name"
                onChange={(e) => set({ fullName: e.target.value })} />
            </Field>
          ) : null}
          <Field label="Email">
            <input {...FIELDS.login.email} className="input" autoComplete="email" required value={form.email}
              onChange={(e) => set({ email: e.target.value })} placeholder="tu@email.com" />
          </Field>
          {mode === "transfer" ? (
            <Field label="Código de traspaso">
              <input {...FIELDS.redeemAdminTransfer.code} className="input" required value={form.code}
                placeholder="XXXXX-XXXXX" autoComplete="one-time-code"
                onChange={(e) => set({ code: e.target.value })} />
            </Field>
          ) : null}
          {mode === "login" || mode === "setup" || mode === "transfer" ? (
            <Field label={mode === "login" ? "Contraseña" : "Crea tu contraseña (mín. 8 caracteres)"}>
              <input {...FIELDS.setupAdmin.password} className="input" type="password" required
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={form.password} onChange={(e) => set({ password: e.target.value })} />
            </Field>
          ) : null}
          {mode === "reset" ? (
            <>
              <Field label="Código de recuperación">
                <input {...FIELDS.resetPassword.code} className="input" inputMode="numeric" required value={form.code}
                  onChange={(e) => set({ code: e.target.value })} placeholder="000000" />
              </Field>
              <Field label="Nueva contraseña (mín. 8 caracteres)">
                <input {...FIELDS.resetPassword.newPassword} className="input" type="password" required
                  autoComplete="new-password" value={form.newPassword}
                  onChange={(e) => set({ newPassword: e.target.value })} />
              </Field>
            </>
          ) : null}
          {error ? <ErrorBox message={error} /> : null}
          {notice ? <OkBox message={notice} /> : null}
          <button type="submit" className="btn-primary w-full" disabled={busy}>
            <span>
              {busy ? "Un momento…"
                : mode === "setup" ? "Crear cuenta de Oscar"
                : mode === "login" ? "Iniciar sesión"
                : mode === "forgot" ? "Pedir código"
                : mode === "transfer" ? "Activar mi cuenta de Oscar"
                : "Restablecer contraseña"}
            </span>
            <LogIn className="h-4 w-4" aria-hidden />
          </button>
        </form>
        <div className="mt-5 space-y-2 text-center text-sm">
          {mode === "login" ? (
            <>
              <button type="button" className="block w-full font-bold text-[var(--accent)] underline"
                onClick={() => { setError(""); setMode("forgot"); }}>
                He olvidado mi contraseña
              </button>
              <button type="button" className="block w-full font-bold text-[var(--accent)] underline"
                onClick={() => { setError(""); setMode("transfer"); }}>
                Soy Oscar y tengo un código de traspaso
              </button>
            </>
          ) : null}
          {mode !== "login" && !needsSetup ? (
            <button type="button" className="font-bold text-[var(--accent)] underline"
              onClick={() => { setError(""); setMode("login"); }}>
              Volver a iniciar sesión
            </button>
          ) : null}
          <p className="text-[var(--dim)]">
            ¿Aún no eres cliente?{" "}
            <button type="button" className="font-bold text-[var(--accent)] underline"
              onClick={() => go("solicitar")}>
              Solicita tu asesoría
            </button>
          </p>
        </div>
        {mode === "login" && !needsSetup ? (
          <div className="mt-6 rounded-[10px] border border-[var(--border)] bg-black/30 p-4 text-left">
            <p className="font-display text-sm font-black uppercase italic text-[var(--accent)]">
              Panel de Oscar y modo prueba
            </p>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-[#d8dade]">
              <li>Entra aquí con el email y la contraseña de administrador que se crearon en la configuración inicial. Nadie puede ver ni recuperar esa contraseña: no la compartas por chat.</li>
              <li>En el panel, abre «Modo prueba TEST» y crea el escenario TEST completo con una contraseña de prueba que elijas tú.</li>
              <li>Cierra sesión y entra como el cliente TEST para ver su área privada; después vuelve como administrador y pulsa «Limpiar datos TEST».</li>
              <li>Para pasarle la cuenta a Oscar: «Cuenta y traspaso» genera un código de un solo uso y él activa su cuenta con su propio email y contraseña.</li>
            </ol>
            <p className="mt-2 text-sm text-[var(--dim)]">
              El código de «He olvidado mi contraseña» es para clientes y lo entrega Oscar desde su
              panel; la contraseña de administrador no se envía por email en esta versión.
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}

/* ---------------- Área del cliente ---------------- */

function PlanView({ plan }: { plan: Plan }) {
  const days = [...new Set(plan.items.map((i) => i.dayLabel))];
  return (
    <article className="card p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="font-display text-xl font-black uppercase italic">{plan.title}</h3>
        {plan.active ? <StatusPill value="activo" map={{ activo: "Plan activo" }} /> : null}
      </div>
      {plan.description ? (
        <Paragraphs text={plan.description} className="mt-2 text-sm text-[var(--dim)]" />
      ) : null}
      {plan.items.length === 0 ? (
        <p className="mt-4 text-sm text-[var(--dim)]">Oscar aún no ha añadido ejercicios a este plan.</p>
      ) : (
        days.map((day) => (
          <div key={day} className="mt-5">
            <h4 className="text-[13px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">{day}</h4>
            <ul className="mt-2 divide-y divide-[var(--border)]">
              {plan.items.filter((i) => i.dayLabel === day).map((item) => (
                <li key={item.id} className="py-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-bold">{item.exerciseName}</span>
                    <span className="text-sm font-extrabold text-[var(--accent)]">
                      {item.sets} × {item.reps}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[13px] text-[var(--dim)]">
                    Descanso {item.restSeconds}s{item.rir ? ` · RIR ${item.rir}` : ""}{item.notes ? ` · ${item.notes}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
    </article>
  );
}

function WeightChart({ bundle }: { bundle: Bundle }) {
  const points = bundle.progress.filter((p) => p.weightKg !== null);
  if (points.length < 2) return null;
  const weights = points.map((p) => p.weightKg ?? 0);
  const min = Math.min(...weights) - 1;
  const max = Math.max(...weights) + 1;
  const w = 560, h = 160, pad = 24;
  const x = (i: number) => pad + (i * (w - pad * 2)) / (points.length - 1);
  const y = (v: number) => h - pad - ((v - min) / (max - min)) * (h - pad * 2);
  const line = points.map((p, i) => `${x(i)},${y(p.weightKg ?? 0)}`).join(" ");
  return (
    <figure className="card p-5">
      <figcaption className="mb-3 text-[13px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">
        Evolución del peso (kg)
      </figcaption>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img"
        aria-label={`Peso de ${weights[0]} a ${weights[weights.length - 1]} kilos`}>
        <polyline points={line} fill="none" stroke="#ffd400" strokeWidth="3" strokeLinejoin="round" />
        {points.map((p, i) => (
          <g key={p.id}>
            <circle cx={x(i)} cy={y(p.weightKg ?? 0)} r="4.5" fill="#070707" stroke="#ffd400" strokeWidth="2.5" />
            <text x={x(i)} y={y(p.weightKg ?? 0) - 10} textAnchor="middle" fill="#f5f5f2" fontSize="13" fontWeight="700">
              {p.weightKg}
            </text>
          </g>
        ))}
      </svg>
      <p className="mt-1 flex justify-between text-xs text-[var(--dim)]">
        <span>{fmtDate(points[0]?.date ?? "")}</span>
        <span>{fmtDate(points[points.length - 1]?.date ?? "")}</span>
      </p>
    </figure>
  );
}

async function readPhoto(file: File | null): Promise<{ base64: string; mime: string }> {
  if (!file) return { base64: "", mime: "" };
  const { dataBase64, mimeType } = await fileToBase64(file);
  return { base64: dataBase64, mime: mimeType };
}

export function ClientArea({
  token, profile, onProfile,
}: {
  token: string; profile: Profile; onProfile: (p: Profile) => void;
}) {
  const qc = useQueryClient();
  const [tab, setTab] = useState("resumen");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const dash = useQuery({
    queryKey: ["client-dashboard", token],
    queryFn: () => api.clientDashboard({ token }),
  });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["client-dashboard", token] });
  const fail = (e: unknown) => setError(errText(e));
  const done = (msg: string) => { setError(""); setNotice(msg); invalidate(); };

  const [workout, setWorkout] = useState({ title: "", date: todayISO(), duration: "", notes: "" });
  const logWorkout = useMutation({
    mutationFn: () => api.logWorkout({
      token, title: workout.title.trim(), date: workout.date,
      durationMin: workout.duration ? Number(workout.duration) : null,
      notes: workout.notes.trim(), planId: null,
    }),
    onSuccess: () => { setWorkout({ title: "", date: todayISO(), duration: "", notes: "" }); done("Sesión registrada. ¡Buen trabajo!"); },
    onError: fail,
  });
  const deleteWorkout = useMutation({
    mutationFn: (id: string) => api.deleteWorkout({ token, id }),
    onSuccess: () => done("Sesión eliminada."), onError: fail,
  });
  const [progress, setProgress] = useState({ date: todayISO(), weight: "", waist: "", chest: "", arm: "", thigh: "", notes: "" });
  const addProgress = useMutation({
    mutationFn: async () => {
      const photo = await readPhoto(progressPhoto);
      return api.addProgress({
        token, date: progress.date,
        weightKg: progress.weight ? Number(progress.weight.replace(",", ".")) : null,
        waistCm: progress.waist ? Number(progress.waist.replace(",", ".")) : null,
        chestCm: progress.chest ? Number(progress.chest.replace(",", ".")) : null,
        armCm: progress.arm ? Number(progress.arm.replace(",", ".")) : null,
        thighCm: progress.thigh ? Number(progress.thigh.replace(",", ".")) : null,
        photoBase64: photo.base64, photoMime: photo.mime,
        notes: progress.notes.trim(),
      });
    },
    onSuccess: () => { setProgress({ date: todayISO(), weight: "", waist: "", chest: "", arm: "", thigh: "", notes: "" }); setProgressPhoto(null); done("Progreso registrado."); },
    onError: fail,
  });
  const deleteProgress = useMutation({
    mutationFn: (id: string) => api.deleteProgress({ token, id }),
    onSuccess: () => done("Registro eliminado."), onError: fail,
  });
  const [checkNotes, setCheckNotes] = useState("");
  const [checkTarget, setCheckTarget] = useState<string | null>(null);
  const submitCheck = useMutation({
    mutationFn: async () => {
      const photo = await readPhoto(checkPhoto);
      const parts = [
        checkExtra.weight ? `Peso: ${checkExtra.weight} kg` : "",
        checkExtra.waist ? `Cintura: ${checkExtra.waist} cm` : "",
        checkExtra.feelings ? `Sensaciones: ${checkExtra.feelings}` : "",
        checkNotes.trim(),
        checkExtra.doubts ? `Dudas: ${checkExtra.doubts}` : "",
      ].filter(Boolean);
      return api.submitCheckIn({
        token, checkInId: checkTarget, notes: parts.join("\n"),
        photoBase64: photo.base64, photoMime: photo.mime,
      });
    },
    onSuccess: () => { setCheckNotes(""); setCheckExtra({ weight: "", waist: "", feelings: "", doubts: "" }); setCheckPhoto(null); setCheckTarget(null); done("Revisión enviada. Oscar te responderá aquí."); },
    onError: fail,
  });
  const [profileForm, setProfileForm] = useState({ fullName: profile.fullName, phone: profile.phone });
  const saveProfile = useMutation({
    mutationFn: () => api.updateProfile({
      token, fullName: profileForm.fullName.trim(), phone: profileForm.phone.trim(),
    }),
    onSuccess: (d) => { onProfile(d.profile); done("Perfil actualizado."); },
    onError: fail,
  });
  const [passwords, setPasswords] = useState({ current: "", next: "" });
  const changePassword = useMutation({
    mutationFn: () => api.changePassword({
      token, currentPassword: passwords.current, newPassword: passwords.next,
    }),
    onSuccess: () => { setPasswords({ current: "", next: "" }); done("Contraseña cambiada."); },
    onError: fail,
  });
  const [setLog, setSetLog] = useState({ exerciseName: "", date: todayISO(), weight: "", reps: "", rpe: "", notes: "" });
  const logSet = useMutation({
    mutationFn: () => api.logExerciseSet({
      token, exerciseName: setLog.exerciseName.trim(), date: setLog.date,
      weightKg: setLog.weight ? Number(setLog.weight.replace(",", ".")) : null,
      reps: setLog.reps ? Number(setLog.reps) : null,
      rpe: setLog.rpe ? Number(setLog.rpe.replace(",", ".")) : null,
      notes: setLog.notes.trim(),
    }),
    onSuccess: () => { setSetLog({ ...setLog, weight: "", reps: "", rpe: "", notes: "" }); done("Serie registrada."); },
    onError: fail,
  });
  const deleteSetLog = useMutation({
    mutationFn: (id: string) => api.deleteExerciseLog({ token, id }),
    onSuccess: () => done("Registro eliminado."), onError: fail,
  });
  const [nutritionLog, setNutritionLog] = useState({ date: todayISO(), compliance: 4, notes: "" });
  const logNutrition = useMutation({
    mutationFn: () => api.logNutritionDay({
      token, date: nutritionLog.date, compliance: nutritionLog.compliance, notes: nutritionLog.notes.trim(),
    }),
    onSuccess: () => { setNutritionLog({ ...nutritionLog, notes: "" }); done("Cumplimiento de nutrición registrado."); },
    onError: fail,
  });
  const [messageBody, setMessageBody] = useState("");
  const [messageError, setMessageError] = useState("");
  const sendMessage = useMutation({
    mutationFn: () => api.sendMessage({ token, clientId: null, body: messageBody.trim() }),
    onSuccess: () => { setMessageBody(""); done("Mensaje enviado a Oscar."); },
    onError: fail,
  });
  const [progressPhoto, setProgressPhoto] = useState<File | null>(null);
  const [checkPhoto, setCheckPhoto] = useState<File | null>(null);
  const [checkExtra, setCheckExtra] = useState({ weight: "", waist: "", feelings: "", doubts: "" });
  const markRead = useMutation({
    mutationFn: () => api.markNotificationsRead({ token }),
    onSuccess: invalidate, onError: fail,
  });

  if (dash.isPending) return <Loading label="Cargando tu área privada…" />;
  if (dash.error || !dash.data) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-14">
        <ErrorBox message={errText(dash.error)} />
      </section>
    );
  }
  const { client, bundle, notifications, service, iban } = dash.data;
  const renewalLeft = daysUntil(client.endDate);
  const weekStart = new Date(); weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const weekSessions = bundle.sessions.filter((s) => s.date >= weekStart.toISOString().slice(0, 10)).length;
  const unread = notifications.filter((n) => !n.read).length;
  const tabs = [
    { id: "resumen", label: "Resumen", icon: UserRound },
    ...(client.moduleTraining ? [{ id: "entrenamiento", label: "Entrenamiento", icon: Dumbbell }] : []),
    ...(client.moduleNutrition ? [{ id: "nutricion", label: "Nutrición", icon: Salad }] : []),
    { id: "progreso", label: "Progreso", icon: LineChart },
    { id: "revisiones", label: "Revisiones", icon: CalendarCheck },
    { id: "mensajes", label: "Mensajes", icon: Send },
    { id: "pagos", label: "Mi plan y pagos", icon: Wallet },
    { id: "perfil", label: "Perfil", icon: KeyRound },
  ];
  const activePlan = bundle.plans.find((p) => p.active) ?? bundle.plans[0];
  const activeNutrition = bundle.nutrition.find((n) => n.active) ?? bundle.nutrition[0];
  const lastProgress = [...bundle.progress].reverse().find((p) => p.weightKg !== null);
  const pendingCheck = bundle.checkIns.find((c) => c.status === "pendiente");

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <SectionHead
        kicker="Tu área privada"
        title={`Hola, ${client.fullName.split(" ")[0]}`}
        sub={client.goal ? `Tu objetivo: ${client.goal}` : "Aquí tienes tu plan, tu progreso y tus revisiones."}
      />
      <nav className="mb-7 flex flex-wrap gap-2" aria-label="Secciones de tu área privada">
        {tabs.map((t) => (
          <button key={t.id} type="button" aria-pressed={tab === t.id}
            onClick={() => { setTab(t.id); setError(""); setNotice(""); }}
            className={`chip ${tab === t.id ? "chip-on" : ""} px-4 py-2.5 text-sm`}>
            <t.icon className="h-4 w-4" aria-hidden /> {t.label}
          </button>
        ))}
      </nav>
      {error ? <div className="mb-5"><ErrorBox message={error} /></div> : null}
      {notice ? <div className="mb-5"><OkBox message={notice} /></div> : null}

      {tab === "resumen" ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Tu plan", value: service ? service.name.replace("Asesoría 1:1 · ", "") : "Sin asignar" },
              { label: "Renovación", value: client.endDate ? `${fmtDate(client.endDate)}${renewalLeft !== null ? ` (${renewalLeft < 0 ? "vencido" : `${renewalLeft} días`})` : ""}` : "Por definir" },
              { label: "Sesiones esta semana", value: String(weekSessions) },
              { label: "Último peso", value: lastProgress?.weightKg ? `${lastProgress.weightKg} kg` : "Sin registrar" },
              { label: "Sesiones registradas", value: String(bundle.sessions.length) },
              { label: "Próxima revisión", value: client.nextCheckIn ? fmtDate(client.nextCheckIn) : pendingCheck ? fmtDate(pendingCheck.scheduledDate) : "Por programar" },
            ].map((s) => (
              <div key={s.label} className="card p-5">
                <p className="text-[12px] font-black uppercase tracking-[0.18em] text-[var(--dim)]">{s.label}</p>
                <p className="font-display mt-1.5 text-2xl font-black italic">{s.value}</p>
              </div>
            ))}
          </div>

          {(() => {
            const logs = [...bundle.nutritionLogs].slice(0, 14).reverse();
            const avg = logs.length
              ? logs.reduce((sum, l) => sum + l.compliance, 0) / logs.length : 0;
            const nextAction = pendingCheck && !pendingCheck.clientNotes
              ? { label: "Envía tu revisión pendiente", tab: "revisiones" }
              : weekSessions === 0
                ? { label: "Registra tu primera sesión de la semana", tab: "entrenamiento" }
                : !logs.length
                  ? { label: "Registra tu cumplimiento de nutrición de hoy", tab: "nutricion" }
                  : { label: "Revisa tu plan y registra la próxima sesión", tab: "entrenamiento" };
            return (
              <div className="grid gap-5 lg:grid-cols-2">
                <div className="card slash p-6">
                  <p className="text-[12px] font-black uppercase tracking-[0.2em] text-[var(--accent)]">Siguiente acción</p>
                  <p className="font-display mt-2 text-2xl font-black uppercase italic leading-tight">{nextAction.label}</p>
                  <button type="button" className="btn-primary mt-4"
                    onClick={() => { setTab(nextAction.tab); setError(""); setNotice(""); }}>
                    <span>Ir ahora</span>
                  </button>
                  {client.isTest ? (
                    <p className="mt-3 text-sm font-bold text-[var(--danger)]">
                      Cuenta TEST de prueba: datos de ejemplo eliminables desde el panel.
                    </p>
                  ) : null}
                </div>
                <div className="card p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-black uppercase italic">Adherencia nutrición</h3>
                    <span className="text-sm font-black text-[var(--accent)]">
                      {logs.length ? `${avg.toLocaleString("es-ES", { maximumFractionDigits: 1 })}/5 de media` : "Sin registros"}
                    </span>
                  </div>
                  {logs.length ? (
                    <div className="mt-4 flex items-end gap-1.5" role="img"
                      aria-label={`Cumplimiento de nutrición de los últimos ${logs.length} registros, media ${avg.toFixed(1)} de 5`}>
                      {logs.map((l) => (
                        <div key={l.id} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                          <div className="flex h-20 w-full items-end rounded bg-black/40">
                            <div className={`w-full rounded ${l.compliance >= 4 ? "bg-[var(--accent)]" : l.compliance === 3 ? "bg-[#8a7300]" : "bg-[var(--danger)]"}`}
                              style={{ height: `${(l.compliance / 5) * 100}%` }} />
                          </div>
                          <span className="text-[10px] font-bold text-[var(--dim)]">{l.compliance}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-[var(--dim)]">
                      Registra tu cumplimiento diario (1-5) en Nutrición y aquí verás tu adherencia.
                    </p>
                  )}
                </div>
              </div>
            );
          })()}

          {notifications.length ? (
            <div className="card p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 font-display text-lg font-black uppercase italic">
                  <Bell className="h-5 w-5 text-[var(--accent)]" aria-hidden /> Avisos
                  {unread ? <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-xs font-black text-black">{unread} nuevos</span> : null}
                </h3>
                {unread ? (
                  <button type="button" className="text-sm font-bold text-[var(--accent)] underline"
                    onClick={() => markRead.mutate()}>
                    Marcar como leídos
                  </button>
                ) : null}
              </div>
              <ul className="mt-4 space-y-3">
                {notifications.slice(0, 6).map((n) => (
                  <li key={n.id} className={`rounded-[10px] border p-3.5 ${n.read ? "border-[var(--border)]" : "border-[rgba(255,212,0,.5)] bg-[rgba(255,212,0,.05)]"}`}>
                    <p className="text-sm font-bold">{n.title}
                      <span className="ml-2 text-xs font-semibold text-[var(--dim)]">{fmtDateTime(n.createdAt)}</span>
                    </p>
                    {n.body ? <p className="mt-1 text-sm text-[var(--dim)]">{n.body}</p> : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="grid gap-5 lg:grid-cols-2">
            <div>
              <h3 className="mb-3 font-display text-lg font-black uppercase italic">Tu entrenamiento</h3>
              {client.moduleTraining && activePlan ? <PlanView plan={activePlan} />
                : <Empty title="Sin plan todavía" body="Cuando Oscar te asigne tu plan de entrenamiento, aparecerá aquí." />}
            </div>
            <div>
              <h3 className="mb-3 font-display text-lg font-black uppercase italic">Tu nutrición</h3>
              {client.moduleNutrition && activeNutrition ? (
                <article className="card p-6">
                  <h4 className="font-display text-xl font-black uppercase italic">{activeNutrition.title}</h4>
                  {activeNutrition.guidelines ? <Paragraphs text={activeNutrition.guidelines} className="mt-3 text-sm text-[#d8dade]" /> : null}
                  {activeNutrition.meals ? (
                    <>
                      <h5 className="mt-5 text-[13px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">Comidas y pautas</h5>
                      <Paragraphs text={activeNutrition.meals} className="mt-2 text-sm text-[#d8dade]" />
                    </>
                  ) : null}
                </article>
              ) : <Empty title="Sin plan de nutrición" body="Cuando Oscar te asigne tus pautas de nutrición, aparecerán aquí." />}
            </div>
          </div>
        </div>
      ) : null}

      {tab === "entrenamiento" ? (
        <div className="space-y-6">
          {bundle.plans.length ? bundle.plans.map((p) => <PlanView key={p.id} plan={p} />)
            : <Empty title="Sin plan todavía" body="Oscar aún no te ha asignado un plan de entrenamiento." />}
          <form className="card p-6" onSubmit={(e) => {
            e.preventDefault();
            if (workout.title.trim().length < 2) { setError("Escribe qué sesión has hecho."); return; }
            logWorkout.mutate();
          }}>
            <h3 className="font-display text-lg font-black uppercase italic">Registrar sesión</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Sesión realizada *">
                <input {...FIELDS.logWorkout.title} className="input" value={workout.title} placeholder="Ej.: Día 1 · Empuje"
                  onChange={(e) => setWorkout({ ...workout, title: e.target.value })} />
              </Field>
              <Field label="Fecha">
                <input {...FIELDS.logWorkout.date} className="input" value={workout.date}
                  onChange={(e) => setWorkout({ ...workout, date: e.target.value })} />
              </Field>
              <Field label="Duración (minutos)">
                <input {...FIELDS.logWorkout.durationMin} className="input" inputMode="numeric"
                  value={workout.duration} placeholder="60"
                  onChange={(e) => setWorkout({ ...workout, duration: e.target.value })} />
              </Field>
              <Field label="Notas">
                <input {...FIELDS.logWorkout.notes} className="input" value={workout.notes} placeholder="Sensaciones, cargas, molestias…"
                  onChange={(e) => setWorkout({ ...workout, notes: e.target.value })} />
              </Field>
            </div>
            <button type="submit" className="btn-primary mt-5" disabled={logWorkout.isPending}>
              <span>{logWorkout.isPending ? "Guardando…" : "Guardar sesión"}</span>
              <Check className="h-4 w-4" aria-hidden />
            </button>
          </form>
          <form className="card p-6" onSubmit={(e) => {
            e.preventDefault();
            if (setLog.exerciseName.trim().length < 2) { setError("Escribe el ejercicio de la serie."); return; }
            logSet.mutate();
          }}>
            <h3 className="font-display text-lg font-black uppercase italic">Registrar serie (peso · reps · RPE)</h3>
            <p className="mt-1 text-sm text-[var(--dim)]">Tu mejor serie de cada ejercicio alimenta tu 1RM estimado.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Ejercicio *">
                <input {...FIELDS.logExerciseSet.exerciseName} className="input" list="plan-exercises" value={setLog.exerciseName}
                  placeholder="Press banca con barra"
                  onChange={(e) => setSetLog({ ...setLog, exerciseName: e.target.value })} />
                <datalist id="plan-exercises">
                  {[...new Set(bundle.plans.flatMap((pl) => pl.items.map((i) => i.exerciseName)))].map((n) => (
                    <option key={n} value={n} />
                  ))}
                </datalist>
              </Field>
              <Field label="Fecha">
                <input {...FIELDS.logExerciseSet.date} className="input" type="date" value={setLog.date}
                  onChange={(e) => setSetLog({ ...setLog, date: e.target.value })} />
              </Field>
              <Field label="Peso (kg)">
                <input {...FIELDS.logExerciseSet.weightKg} className="input" inputMode="decimal" value={setLog.weight} placeholder="80"
                  onChange={(e) => setSetLog({ ...setLog, weight: e.target.value })} />
              </Field>
              <Field label="Repeticiones">
                <input {...FIELDS.logExerciseSet.reps} className="input" inputMode="numeric" value={setLog.reps} placeholder="8"
                  onChange={(e) => setSetLog({ ...setLog, reps: e.target.value })} />
              </Field>
              <Field label="RPE (1-10)">
                <input {...FIELDS.logExerciseSet.rpe} className="input" inputMode="decimal" value={setLog.rpe} placeholder="8"
                  onChange={(e) => setSetLog({ ...setLog, rpe: e.target.value })} />
              </Field>
              <Field label="Notas">
                <input {...FIELDS.logExerciseSet.notes} className="input" value={setLog.notes} placeholder="Técnica, sensaciones…"
                  onChange={(e) => setSetLog({ ...setLog, notes: e.target.value })} />
              </Field>
            </div>
            <button type="submit" className="btn-primary mt-5" disabled={logSet.isPending}>
              <span>{logSet.isPending ? "Guardando…" : "Guardar serie"}</span>
            </button>
            {bundle.exerciseLogs.length ? (
              <ul className="mt-5 space-y-2.5">
                {bundle.exerciseLogs.slice(0, 15).map((e) => {
                  const est = e.weightKg && e.reps ? e.weightKg * (1 + e.reps / 30) : null;
                  return (
                    <li key={e.id} className="flex items-start justify-between gap-3 rounded-[10px] border border-[var(--border)] px-3.5 py-2.5 text-sm">
                      <span>
                        <strong>{e.exerciseName}</strong>
                        <span className="text-[var(--dim)]"> · {fmtDate(e.date)}
                          {e.weightKg ? ` · ${e.weightKg} kg × ${e.reps ?? "?"}` : ""}
                          {e.rpe ? ` · RPE ${e.rpe}` : ""}
                          {est ? ` · 1RM est. ${est.toLocaleString("es-ES", { maximumFractionDigits: 1 })} kg` : ""}
                          {e.notes ? ` · ${e.notes}` : ""}</span>
                      </span>
                      <button type="button" aria-label={`Eliminar registro de ${e.exerciseName}`}
                        className="rounded-lg border border-[var(--border)] p-2 text-[var(--dim)] hover:text-[var(--danger)]"
                        onClick={() => deleteSetLog.mutate(e.id)}>
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </form>
          <div>
            <h3 className="mb-3 font-display text-lg font-black uppercase italic">Historial</h3>
            {bundle.sessions.length ? (
              <ul className="space-y-3">
                {bundle.sessions.map((s) => (
                  <li key={s.id} className="card flex items-start justify-between gap-3 p-4">
                    <div>
                      <p className="font-bold">{s.title}</p>
                      <p className="text-sm text-[var(--dim)]">
                        {fmtDate(s.date)}{s.durationMin ? ` · ${s.durationMin} min` : ""}{s.notes ? ` · ${s.notes}` : ""}
                      </p>
                    </div>
                    <button type="button" aria-label={`Eliminar sesión ${s.title}`}
                      className="rounded-lg border border-[var(--border)] p-2 text-[var(--dim)] hover:text-[var(--danger)]"
                      onClick={() => deleteWorkout.mutate(s.id)}>
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            ) : <Empty title="Sin sesiones registradas" body="Registra tu primera sesión con el formulario de arriba." />}
          </div>
        </div>
      ) : null}

      {tab === "nutricion" ? (
        <div className="space-y-6">
          {bundle.nutrition.length ? bundle.nutrition.map((n) => (
            <article key={n.id} className="card p-6">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="font-display text-xl font-black uppercase italic">{n.title}</h3>
                {n.active ? <StatusPill value="activo" map={{ activo: "Plan activo" }} /> : null}
              </div>
              {n.calories || n.proteinG ? (
                <p className="mt-3 flex flex-wrap gap-2">
                  {[n.calories ? `${fmtNum(n.calories)} kcal/día` : "", n.proteinG ? `Proteína ${n.proteinG} g` : "",
                    n.carbsG ? `Carbohidratos ${n.carbsG} g` : "", n.fatG ? `Grasas ${n.fatG} g` : ""]
                    .filter(Boolean).map((chip) => (
                      <span key={chip} className="rounded-full border border-[rgba(255,212,0,.5)] px-3 py-1.5 text-[13px] font-black text-[var(--accent)]">{chip}</span>
                    ))}
                </p>
              ) : null}
              {n.guidelines ? (
                <>
                  <h4 className="mt-5 text-[13px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">Pautas generales</h4>
                  <Paragraphs text={n.guidelines} className="mt-2 text-[15px] text-[#d8dade]" />
                </>
              ) : null}
              {n.meals ? (
                <>
                  <h4 className="mt-5 text-[13px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">Comidas</h4>
                  <Paragraphs text={n.meals} className="mt-2 text-[15px] text-[#d8dade]" />
                </>
              ) : null}
            </article>
          )) : <Empty title="Sin plan de nutrición" body="Cuando Oscar te asigne tus pautas, aparecerán aquí." />}
          <form className="card p-6" onSubmit={(e) => { e.preventDefault(); logNutrition.mutate(); }}>
            <h3 className="font-display text-lg font-black uppercase italic">Cumplimiento de hoy</h3>
            <p className="mt-1 text-sm text-[var(--dim)]">Valora del 1 al 5 cómo has seguido tu nutrición. Oscar lo ve en tu ficha.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <Field label="Fecha">
                <input {...FIELDS.logNutritionDay.date} className="input" type="date" value={nutritionLog.date}
                  onChange={(e) => setNutritionLog({ ...nutritionLog, date: e.target.value })} />
              </Field>
              <Field label={`Cumplimiento: ${nutritionLog.compliance}/5`}>
                <input type="range" min={1} max={5} step={1} value={nutritionLog.compliance}
                  aria-label="Cumplimiento de nutrición del 1 al 5" className="mt-3 w-full accent-[#ffd400]"
                  onChange={(e) => setNutritionLog({ ...nutritionLog, compliance: Number(e.target.value) })} />
              </Field>
              <Field label="Notas">
                <input {...FIELDS.logNutritionDay.notes} className="input" value={nutritionLog.notes} placeholder="Comida fuera, hambre, antojos…"
                  onChange={(e) => setNutritionLog({ ...nutritionLog, notes: e.target.value })} />
              </Field>
            </div>
            <button type="submit" className="btn-primary mt-5" disabled={logNutrition.isPending}>
              <span>Guardar cumplimiento</span>
            </button>
            {bundle.nutritionLogs.length ? (
              <ul className="mt-4 flex flex-wrap gap-2">
                {bundle.nutritionLogs.slice(0, 14).map((n) => (
                  <li key={n.id} className="rounded-full border border-[var(--border)] px-3 py-1.5 text-[13px] font-bold">
                    {fmtDate(n.date)} · <span className="text-[var(--accent)]">{n.compliance}/5</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </form>
        </div>
      ) : null}

      {tab === "progreso" ? (
        <div className="space-y-6">
          <WeightChart bundle={bundle} />
          <form className="card p-6" onSubmit={(e) => { e.preventDefault(); addProgress.mutate(); }}>
            <h3 className="font-display text-lg font-black uppercase italic">Registrar medición</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Fecha">
                <input {...FIELDS.addProgress.date} className="input" value={progress.date}
                  onChange={(e) => setProgress({ ...progress, date: e.target.value })} />
              </Field>
              <Field label="Peso (kg)">
                <input {...FIELDS.addProgress.weightKg} className="input" inputMode="decimal" value={progress.weight} placeholder="80.5"
                  onChange={(e) => setProgress({ ...progress, weight: e.target.value })} />
              </Field>
              <Field label="Cintura (cm)">
                <input {...FIELDS.addProgress.waistCm} className="input" inputMode="decimal" value={progress.waist} placeholder="84"
                  onChange={(e) => setProgress({ ...progress, waist: e.target.value })} />
              </Field>
              <Field label="Pecho (cm)">
                <input {...FIELDS.addProgress.chestCm} className="input" inputMode="decimal" value={progress.chest} placeholder="105"
                  onChange={(e) => setProgress({ ...progress, chest: e.target.value })} />
              </Field>
              <Field label="Brazo (cm)">
                <input {...FIELDS.addProgress.armCm} className="input" inputMode="decimal" value={progress.arm} placeholder="38"
                  onChange={(e) => setProgress({ ...progress, arm: e.target.value })} />
              </Field>
              <Field label="Muslo (cm)">
                <input {...FIELDS.addProgress.thighCm} className="input" inputMode="decimal" value={progress.thigh} placeholder="60"
                  onChange={(e) => setProgress({ ...progress, thigh: e.target.value })} />
              </Field>
              <Field label="Notas">
                <input {...FIELDS.addProgress.notes} className="input" value={progress.notes} placeholder="En ayunas, tras entrenar…"
                  onChange={(e) => setProgress({ ...progress, notes: e.target.value })} />
              </Field>
              <Field label="Foto de progreso (privada, solo la ve Oscar)" hint="JPG, PNG o WebP, máx. 4,5 MB.">
                <input type="file" accept="image/jpeg,image/png,image/webp" className="input"
                  aria-label="Foto de progreso"
                  onChange={(e) => setProgressPhoto(e.target.files?.[0] ?? null)} />
              </Field>
            </div>
            <button type="submit" className="btn-primary mt-5" disabled={addProgress.isPending}>
              <span>{addProgress.isPending ? "Guardando…" : "Guardar medición"}</span>
            </button>
          </form>
          {bundle.progress.length ? (
            <ul className="space-y-3">
              {[...bundle.progress].reverse().map((p) => (
                <li key={p.id} className="card flex items-start justify-between gap-3 p-4">
                  <div>
                    <p className="font-bold">
                      {p.weightKg ? `${p.weightKg} kg` : "Sin peso"}
                      {p.waistCm ? ` · cintura ${p.waistCm} cm` : ""}
                      {p.chestCm ? ` · pecho ${p.chestCm}` : ""}{p.armCm ? ` · brazo ${p.armCm}` : ""}{p.thighCm ? ` · muslo ${p.thighCm}` : ""}
                    </p>
                    <p className="text-sm text-[var(--dim)]">{fmtDate(p.date)}{p.notes ? ` · ${p.notes}` : ""}</p>
                    {p.photoUrl ? <img src={p.photoUrl} alt={`Foto de progreso del ${fmtDate(p.date)}`} className="mt-2 max-h-56 rounded-[10px] border border-[var(--border)] object-contain" /> : null}
                  </div>
                  <button type="button" aria-label={`Eliminar medición del ${fmtDate(p.date)}`}
                    className="rounded-lg border border-[var(--border)] p-2 text-[var(--dim)] hover:text-[var(--danger)]"
                    onClick={() => deleteProgress.mutate(p.id)}>
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          ) : <Empty title="Sin mediciones" body="Registra tu primera medición para ver tu evolución." />}
        </div>
      ) : null}

      {tab === "revisiones" ? (
        <div className="space-y-6">
          <form className="card p-6" onSubmit={(e) => {
            e.preventDefault();
            if (checkNotes.trim().length < 2) { setError("Cuéntale a Oscar cómo ha ido."); return; }
            submitCheck.mutate();
          }}>
            <h3 className="font-display text-lg font-black uppercase italic">
              {pendingCheck ? `Tu revisión del ${fmtDate(pendingCheck.scheduledDate)}` : "Enviar una revisión"}
            </h3>
            <p className="mt-2 text-sm text-[var(--dim)]">
              Cuenta cómo han ido los entrenamientos, la comida, el descanso y cualquier duda.
              Oscar te responderá en esta misma sección.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Peso esta semana (kg)">
                <input className="input" inputMode="decimal" value={checkExtra.weight} placeholder="80.5"
                  onChange={(e) => setCheckExtra({ ...checkExtra, weight: e.target.value })} />
              </Field>
              <Field label="Cintura (cm)">
                <input className="input" inputMode="decimal" value={checkExtra.waist} placeholder="84"
                  onChange={(e) => setCheckExtra({ ...checkExtra, waist: e.target.value })} />
              </Field>
              <Field label="Sensaciones (energía, sueño, hambre)">
                <input className="input" value={checkExtra.feelings} placeholder="Buena energía, sueño regular…"
                  onChange={(e) => setCheckExtra({ ...checkExtra, feelings: e.target.value })} />
              </Field>
              <Field label="Foto de progreso (opcional, privada)">
                <input type="file" accept="image/jpeg,image/png,image/webp" className="input"
                  aria-label="Foto para la revisión"
                  onChange={(e) => setCheckPhoto(e.target.files?.[0] ?? null)} />
              </Field>
            </div>
            <div className="mt-4">
              <Field label="Tu revisión *">
                <textarea {...FIELDS.submitCheckIn.notes} className="input min-h-32" value={checkNotes}
                  placeholder="Esta semana he entrenado…"
                  onChange={(e) => {
                    setCheckNotes(e.target.value);
                    setCheckTarget(pendingCheck?.id ?? null);
                  }} />
              </Field>
            </div>
            <div className="mt-4">
              <Field label="Dudas para Oscar">
                <input className="input" value={checkExtra.doubts} placeholder="¿Subo peso en sentadilla?"
                  onChange={(e) => setCheckExtra({ ...checkExtra, doubts: e.target.value })} />
              </Field>
            </div>
            <button type="submit" className="btn-primary mt-5" disabled={submitCheck.isPending}>
              <span>{submitCheck.isPending ? "Enviando…" : "Enviar revisión"}</span>
            </button>
          </form>
          {bundle.checkIns.length ? (
            <ul className="space-y-4">
              {bundle.checkIns.map((c) => (
                <li key={c.id} className="card p-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-bold">{c.scheduledDate ? fmtDate(c.scheduledDate) : fmtDateTime(c.createdAt)}</span>
                    <StatusPill value={c.status}
                      map={{ pendiente: "Pendiente", completada: "Enviada", cancelada: "Cancelada" }} />
                  </div>
                  {c.photoUrl ? <img src={c.photoUrl} alt="Foto de tu revisión" className="mt-3 max-h-56 rounded-[10px] border border-[var(--border)] object-contain" /> : null}
                  {c.clientNotes ? (
                    <div className="mt-3">
                      <p className="text-[12px] font-black uppercase tracking-wider text-[var(--dim)]">Tu mensaje</p>
                      <Paragraphs text={c.clientNotes} className="mt-1 text-sm text-[#d8dade]" />
                    </div>
                  ) : null}
                  {c.coachFeedback ? (
                    <div className="mt-4 rounded-[10px] border border-[rgba(255,212,0,.4)] bg-[rgba(255,212,0,.05)] p-4">
                      <p className="text-[12px] font-black uppercase tracking-wider text-[var(--accent)]">Respuesta de Oscar</p>
                      <Paragraphs text={c.coachFeedback} className="mt-1 text-sm" />
                    </div>
                  ) : c.status === "completada" ? (
                    <p className="mt-3 text-sm text-[var(--dim)]">Pendiente de la respuesta de Oscar.</p>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : <Empty title="Sin revisiones" body="Envía tu primera revisión con el formulario de arriba." />}
        </div>
      ) : null}

      {tab === "mensajes" ? (
        <div className="card p-6">
          <h3 className="font-display text-lg font-black uppercase italic">Mensajes con Oscar</h3>
          {bundle.messages.length ? (
            <ul className="mt-4 max-h-[28rem] space-y-2.5 overflow-y-auto pr-1">
              {bundle.messages.map((m) => (
                <li key={m.id} className={`max-w-[85%] rounded-[12px] px-4 py-3 text-sm leading-relaxed ${
                  m.sender === "client" ? "ml-auto bg-[rgba(255,212,0,.14)]" : "border border-[var(--border)] bg-black/40"}`}>
                  <p>{m.body}</p>
                  <p className="mt-1 text-[11px] font-bold text-[var(--dim)]">
                    {m.sender === "client" ? "Tú" : "Oscar"} · {fmtDateTime(m.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm text-[var(--dim)]">Sin mensajes todavía. Escribe a Oscar cuando lo necesites.</p>}
          <form className="mt-4 flex gap-2" onSubmit={(e) => {
            e.preventDefault();
            if (!messageBody.trim()) { setMessageError("Escribe un mensaje antes de enviarlo."); return; }
            setMessageError("");
            sendMessage.mutate();
          }}>
            <input {...FIELDS.sendMessage.body} className="input flex-1" value={messageBody}
              placeholder="Escribe a Oscar…" aria-label="Mensaje para Oscar"
              onChange={(e) => setMessageBody(e.target.value)} />
            <button type="submit" className="btn-primary !min-h-12 shrink-0" disabled={sendMessage.isPending}>
              <span>Enviar</span><Send className="h-4 w-4" aria-hidden />
            </button>
          </form>
          {messageError ? <p role="alert" className="mt-2 text-sm font-semibold text-[var(--danger)]">{messageError}</p> : null}
        </div>
      ) : null}

      {tab === "pagos" ? (
        <div className="space-y-6">
          <div className="card slash p-6">
            <p className="text-[12px] font-black uppercase tracking-[0.2em] text-[var(--accent)]">Tu plan</p>
            <h3 className="font-display mt-2 text-2xl font-black uppercase italic">
              {service ? service.name : "Plan por asignar"}
            </h3>
            <p className="mt-2 flex flex-wrap items-center gap-2.5 text-sm">
              <StatusPill value={client.paymentStatus} map={PAYMENT_STATUS} />
              {service?.priceEur ? <span className="font-black text-[var(--accent)]">{fmtEur(service.priceEur)}</span> : null}
              <span className="text-[var(--dim)]">
                {client.startDate ? `Desde el ${fmtDate(client.startDate)}` : ""}
                {client.endDate ? ` · hasta el ${fmtDate(client.endDate)}${renewalLeft !== null ? (renewalLeft < 0 ? " (vencido: habla con Oscar para renovar)" : ` (quedan ${renewalLeft} días)`) : ""}` : ""}
              </span>
            </p>
            <div className="mt-5 rounded-[10px] border border-[var(--border)] bg-black/30 p-4 text-sm leading-relaxed">
              <p className="font-black uppercase tracking-wide text-[var(--accent)]">Cómo renovar o pagar</p>
              <p className="mt-1.5 text-[#d8dade]">
                El pago es por <strong>transferencia bancaria</strong> o en <strong>efectivo</strong>, directamente con Oscar.
                {iban ? <> IBAN: <strong className="select-all text-white">{iban}</strong>. Indica tu nombre en el concepto.</>
                  : " Oscar te pasará los datos de pago por mensaje o Instagram."}
              </p>
              <p className="mt-1.5 text-[var(--dim)]">Sin permanencia más allá de tu plan y sin renovaciones automáticas.</p>
            </div>
          </div>
          <div className="card p-6">
            <h3 className="font-display text-lg font-black uppercase italic">Historial de pagos</h3>
            {bundle.payments.length ? (
              <ul className="mt-4 space-y-2.5">
                {bundle.payments.map((pay) => (
                  <li key={pay.id} className="flex flex-wrap items-center gap-2.5 rounded-[10px] border border-[var(--border)] px-3.5 py-2.5 text-sm">
                    <strong className="text-[var(--accent)]">{fmtEur(pay.amountEur)}</strong>
                    <span>{pay.method === "transferencia" ? "Transferencia" : pay.method === "efectivo" ? "Efectivo" : "Otro"}</span>
                    <span className="text-[var(--dim)]">{fmtDate(pay.paidDate)}
                      {pay.periodEnd ? ` · cubre hasta el ${fmtDate(pay.periodEnd)}` : ""}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 text-sm text-[var(--dim)]">Aún no hay pagos registrados. Cuando Oscar registre tu pago, aparecerá aquí.</p>}
          </div>
        </div>
      ) : null}

      {tab === "perfil" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <form className="card p-6" onSubmit={(e) => { e.preventDefault(); saveProfile.mutate(); }}>
            <h3 className="font-display text-lg font-black uppercase italic">Tus datos</h3>
            <div className="mt-4 space-y-4">
              <Field label="Nombre y apellidos">
                <input {...FIELDS.updateProfile.fullName} className="input" value={profileForm.fullName} autoComplete="name"
                  onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })} />
              </Field>
              <Field label="Teléfono">
                <input {...FIELDS.updateProfile.phone} className="input" value={profileForm.phone} autoComplete="tel"
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} />
              </Field>
              <Field label="Email de acceso">
                <input className="input opacity-60" value={profile.email} disabled />
              </Field>
            </div>
            <button type="submit" className="btn-primary mt-5" disabled={saveProfile.isPending}>
              <span>Guardar datos</span>
            </button>
          </form>
          <form className="card p-6" onSubmit={(e) => { e.preventDefault(); changePassword.mutate(); }}>
            <h3 className="font-display text-lg font-black uppercase italic">Cambiar contraseña</h3>
            <div className="mt-4 space-y-4">
              <Field label="Contraseña actual">
                <input {...FIELDS.changePassword.currentPassword} className="input" type="password" autoComplete="current-password" required
                  value={passwords.current}
                  onChange={(e) => setPasswords({ ...passwords, current: e.target.value })} />
              </Field>
              <Field label="Nueva contraseña (mín. 8 caracteres)">
                <input {...FIELDS.changePassword.newPassword} className="input" type="password" autoComplete="new-password" required
                  value={passwords.next}
                  onChange={(e) => setPasswords({ ...passwords, next: e.target.value })} />
              </Field>
            </div>
            <button type="submit" className="btn-primary mt-5" disabled={changePassword.isPending}>
              <span>Cambiar contraseña</span>
            </button>
          </form>
        </div>
      ) : null}
    </section>
  );
}
