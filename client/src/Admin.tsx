import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
Bell, CalendarCheck, ChevronLeft, ChevronRight, ClipboardList, Database, Dumbbell, LayoutDashboard,
Mail, MessageSquareQuote, Package, Pencil, Phone, Plus, Rocket, Wallet, ArrowUp, ArrowDown, Copy, Send,
Salad, Settings2, Trash2, UserPlus, Users, X, FlaskConical, KeyRound,
} from "lucide-react";
import { api } from "./api";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import {
CLIENT_STATUS, Empty, ErrorBox, Field, Loading, OkBox, Paragraphs,
PAYMENT_STATUS, REQUEST_STATUS, SectionHead, StatusPill, TESTIMONIAL_STATUS,
daysUntil, errText, fmtDate, fmtDateTime, fmtEur, fmtNum, todayISO,
type Client, type Exercise, type Plan, type PublicSite, type RequestRow,
} from "./ui";

const FIELDS = actionFields<typeof Actions>();

type Ctx = {
  token: string;
  fail: (e: unknown) => void;
  done: (msg: string) => void;
  refresh: () => void;
};

const emptyClientForm = {
  fullName: "", email: "", phone: "", goal: "", status: "activo" as Client["status"],
  serviceId: "", startDate: "", nextCheckIn: "", notes: "",
  endDate: "", paymentStatus: "pendiente" as Client["paymentStatus"], paymentMethod: "",
  moduleTraining: true, moduleNutrition: true,
  createAccount: true, temporaryPassword: "",
};

function ClientForm({
  ctx, initial, services, fromRequest, onClose,
}: {
  ctx: Ctx;
  initial: Client | null;
  services: PublicSite["services"];
  fromRequest: RequestRow | null;
  onClose: (createdId?: string) => void;
}) {
  const [form, setForm] = useState(() =>
    initial
      ? {
          ...emptyClientForm, fullName: initial.fullName, email: initial.email,
          phone: initial.phone, goal: initial.goal, status: initial.status,
          serviceId: initial.serviceId ?? "", startDate: initial.startDate,
          nextCheckIn: initial.nextCheckIn, notes: initial.notes,
          endDate: initial.endDate, paymentStatus: initial.paymentStatus,
          paymentMethod: initial.paymentMethod,
          moduleTraining: initial.moduleTraining, moduleNutrition: initial.moduleNutrition,
          createAccount: false,
        }
      : fromRequest
        ? {
            ...emptyClientForm, fullName: fromRequest.fullName, email: fromRequest.email,
            phone: fromRequest.phone, goal: fromRequest.goal,
            serviceId: fromRequest.serviceId ?? "", startDate: todayISO(),
          }
        : { ...emptyClientForm, startDate: todayISO() },
  );
  const set = (p: Partial<typeof form>) => setForm((f) => ({ ...f, ...p }));
  const save = useMutation({
    mutationFn: () => api.saveClient({
      token: ctx.token, id: initial?.id ?? null,
      fullName: form.fullName.trim(), email: form.email.trim(), phone: form.phone.trim(),
      goal: form.goal.trim(), status: form.status,
      serviceId: form.serviceId || null, startDate: form.startDate,
      nextCheckIn: form.nextCheckIn, notes: form.notes,
      moduleTraining: form.moduleTraining, moduleNutrition: form.moduleNutrition,
      endDate: form.endDate, paymentStatus: form.paymentStatus, paymentMethod: form.paymentMethod,
      createAccount: !initial && form.createAccount,
      temporaryPassword: form.temporaryPassword,
      fromRequestId: fromRequest?.id ?? null,
    }),
    onSuccess: (d) => {
      ctx.done(initial ? "Cliente actualizado." : `Cliente ${d.client.fullName} creado.`);
      onClose(d.client.id);
    },
    onError: ctx.fail,
  });
  return (
    <form className="card p-6" onSubmit={(e: FormEvent) => { e.preventDefault(); save.mutate(); }}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-lg font-black uppercase italic">
          {initial ? `Editar a ${initial.fullName}` : fromRequest ? `Convertir solicitud ${fromRequest.code} en cliente` : "Nuevo cliente"}
        </h3>
        <button type="button" aria-label="Cerrar formulario" className="rounded-lg border border-[var(--border)] p-2"
          onClick={() => onClose()}>
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label="Nombre y apellidos *">
          <input {...FIELDS.saveClient.fullName} className="input" required value={form.fullName}
            onChange={(e) => set({ fullName: e.target.value })} />
        </Field>
        <Field label="Email *">
          <input {...FIELDS.saveClient.email} className="input" type="email" required value={form.email}
            onChange={(e) => set({ email: e.target.value })} />
        </Field>
        <Field label="Teléfono">
          <input {...FIELDS.saveClient.phone} className="input" type="tel" value={form.phone}
            onChange={(e) => set({ phone: e.target.value })} />
        </Field>
        <Field label="Objetivo">
          <input {...FIELDS.saveClient.goal} className="input" value={form.goal} placeholder="Ganar masa muscular…"
            onChange={(e) => set({ goal: e.target.value })} />
        </Field>
        <Field label="Estado">
          <select {...FIELDS.saveClient.status} className="input" value={form.status}
            onChange={(e) => set({ status: e.target.value as Client["status"] })}>
            <option value="activo">Activo</option>
            <option value="pausado">Pausado</option>
            <option value="inactivo">Inactivo (sin acceso)</option>
          </select>
        </Field>
        <Field label="Servicio contratado">
          <select {...FIELDS.saveClient.serviceId} className="input" value={form.serviceId}
            onChange={(e) => set({ serviceId: e.target.value })}>
            <option value="">Sin asignar</option>
            {services.map((s) => <option key={s.id} value={s.id}>{s.name}{s.priceEur ? ` · ${fmtEur(s.priceEur)}` : ""}</option>)}
          </select>
        </Field>
        <Field label="Fecha de inicio">
          <input {...FIELDS.saveClient.startDate} className="input" type="date" value={form.startDate}
            onChange={(e) => set({ startDate: e.target.value })} />
        </Field>
        <Field label="Próxima revisión">
          <input {...FIELDS.saveClient.nextCheckIn} className="input" type="date" value={form.nextCheckIn}
            onChange={(e) => set({ nextCheckIn: e.target.value })} />
        </Field>
        <Field label="Fin del plan / renovación" hint="Si lo dejas vacío se calcula desde el inicio y la duración del plan.">
          <input {...FIELDS.saveClient.endDate} className="input" type="date" value={form.endDate}
            onChange={(e) => set({ endDate: e.target.value })} />
        </Field>
        <Field label="Estado del pago">
          <select {...FIELDS.saveClient.paymentStatus} className="input" value={form.paymentStatus}
            onChange={(e) => set({ paymentStatus: e.target.value as Client["paymentStatus"] })}>
            <option value="pendiente">Pendiente</option>
            <option value="pagado">Pagado</option>
            <option value="vencido">Vencido</option>
          </select>
        </Field>
        <Field label="Método de pago">
          <select {...FIELDS.saveClient.paymentMethod} className="input" value={form.paymentMethod}
            onChange={(e) => set({ paymentMethod: e.target.value })}>
            <option value="">Sin definir</option>
            <option value="transferencia">Transferencia bancaria</option>
            <option value="efectivo">Efectivo</option>
          </select>
        </Field>
      </div>
      <div className="mt-4 flex flex-wrap gap-5">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" className="h-5 w-5 accent-[#ffd400]" checked={form.moduleTraining}
            onChange={(e) => set({ moduleTraining: e.target.checked })} />
          Módulo de entrenamiento
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" className="h-5 w-5 accent-[#ffd400]" checked={form.moduleNutrition}
            onChange={(e) => set({ moduleNutrition: e.target.checked })} />
          Módulo de nutrición
        </label>
      </div>
      {!initial ? (
        <div className="mt-4 rounded-[10px] border border-[var(--border)] bg-black/30 p-4">
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" className="h-5 w-5 accent-[#ffd400]" checked={form.createAccount}
              onChange={(e) => set({ createAccount: e.target.checked })} />
            Crear su cuenta de acceso al área privada
          </label>
          {form.createAccount ? (
            <div className="mt-3">
              <Field label="Contraseña temporal (mín. 8 caracteres)"
                hint="Pásasela al cliente por un canal privado; podrá cambiarla en su perfil.">
                <input {...FIELDS.saveClient.temporaryPassword} className="input" required value={form.temporaryPassword}
                  onChange={(e) => set({ temporaryPassword: e.target.value })}
                  placeholder="Ej.: OnTraining2026" />
              </Field>
            </div>
          ) : null}
        </div>
      ) : null}
      <div className="mt-4">
        <Field label="Notas internas (solo las ves tú)">
          <textarea {...FIELDS.saveClient.notes} className="input min-h-20" value={form.notes}
            onChange={(e) => set({ notes: e.target.value })} />
        </Field>
      </div>
      <button type="submit" className="btn-primary mt-5" disabled={save.isPending}>
        <span>{save.isPending ? "Guardando…" : initial ? "Guardar cambios" : "Crear cliente"}</span>
      </button>
    </form>
  );
}

type PlanItemForm = {
  exerciseId: string | null; exerciseName: string; dayLabel: string;
  sets: string; reps: string; restSeconds: number; notes: string; rir: string;
};

function PlanEditor({
  ctx, clientId, plan, onClose,
}: {
  ctx: Ctx; clientId: string; plan: Plan | null;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(plan?.title ?? "");
  const [description, setDescription] = useState(plan?.description ?? "");
  const [active, setActive] = useState(plan?.active ?? true);
  const [items, setItems] = useState<PlanItemForm[]>(
    plan?.items.map((i) => ({ ...i })) ?? [],
  );
  const [pickerQuery, setPickerQuery] = useState("");
  const [pickerGroup, setPickerGroup] = useState("");
  const [pickerEquipment, setPickerEquipment] = useState("");
  const [pickerLevel, setPickerLevel] = useState("");
  const [pickerPage, setPickerPage] = useState(0);
  const PICKER_PAGE_SIZE = 25;
  const pickerResults = useQuery({
    queryKey: ["plan-exercise-picker", pickerQuery, pickerGroup, pickerEquipment, pickerLevel, pickerPage],
    queryFn: () => api.searchExercises({
      token: ctx.token, query: pickerQuery, muscleGroup: pickerGroup,
      equipment: pickerEquipment, level: pickerLevel,
      limit: PICKER_PAGE_SIZE, offset: pickerPage * PICKER_PAGE_SIZE,
    }),
    placeholderData: (previous) => previous,
  });
  const pickerTotal = pickerResults.data?.total ?? 0;
  const pickerPageCount = Math.max(1, Math.ceil(pickerTotal / PICKER_PAGE_SIZE));
  const save = useMutation({
    mutationFn: () => api.saveTrainingPlan({
      token: ctx.token, clientId, id: plan?.id ?? null,
      title: title.trim(), description, active, items,
    }),
    onSuccess: () => { ctx.done("Plan de entrenamiento guardado y visible para el cliente."); onClose(); },
    onError: ctx.fail,
  });
  const patchItem = (idx: number, p: Partial<PlanItemForm>) =>
    setItems((list) => list.map((it, i) => (i === idx ? { ...it, ...p } : it)));
  const addFromLibrary = (ex: Exercise) => {
    setItems((list) => [...list, {
      exerciseId: ex.id, exerciseName: ex.name,
      dayLabel: list[list.length - 1]?.dayLabel ?? "Día 1",
      sets: ex.defaultSets, reps: ex.defaultReps,
      restSeconds: ex.restSeconds, notes: ex.instructions, rir: "2",
    }]);
  };
  return (
    <form className="card p-6" onSubmit={(e) => {
      e.preventDefault();
      if (title.trim().length < 2) { ctx.fail(new Error("Ponle un título al plan.")); return; }
      save.mutate();
    }}>
      <div className="flex items-center justify-between gap-3">
        <h4 className="font-display text-lg font-black uppercase italic">
          {plan ? "Editar plan" : "Nuevo plan de entrenamiento"}
        </h4>
        <button type="button" aria-label="Cerrar editor de plan"
          className="rounded-lg border border-[var(--border)] p-2" onClick={onClose}>
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_auto]">
        <Field label="Título del plan *">
          <input {...FIELDS.saveTrainingPlan.title} className="input" value={title} placeholder="Ej.: Bloque 1 · Volumen"
            onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <label className="flex items-end gap-2 pb-2 text-sm font-semibold">
          <input type="checkbox" className="h-5 w-5 accent-[#ffd400]" checked={active}
            onChange={(e) => setActive(e.target.checked)} /> Plan activo
        </label>
      </div>
      <div className="mt-4">
        <Field label="Indicaciones generales">
          <textarea {...FIELDS.saveTrainingPlan.description} className="input min-h-20" value={description}
            placeholder="Frecuencia, progresión, técnica…"
            onChange={(e) => setDescription(e.target.value)} />
        </Field>
      </div>
      <div className="mt-5 rounded-[10px] border border-[var(--border)] bg-black/30 p-4">
        <p className="text-[13px] font-bold uppercase tracking-wide text-[var(--dim)]">
          Añadir desde la biblioteca
          {pickerResults.data ? (
            <span className="ml-2 text-[var(--accent)]">
              {fmtNum(pickerResults.data.library.total)} ejercicios
            </span>
          ) : null}
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div className="min-w-52 flex-1">
            <Field label="Buscar ejercicio">
              <input {...FIELDS.searchExercises.query} className="input" value={pickerQuery}
                placeholder="Press banca, jalón, sentadilla búlgara…"
                onChange={(e) => { setPickerQuery(e.target.value); setPickerPage(0); }} />
            </Field>
          </div>
          <div className="min-w-44">
            <Field label="Grupo muscular">
              <select className="input" value={pickerGroup}
                onChange={(e) => { setPickerGroup(e.target.value); setPickerPage(0); }}>
                <option value="">Todos los grupos</option>
                {(pickerResults.data?.library.groups ?? []).map((g) => (
                  <option key={g.name} value={g.name}>{g.name} ({g.count})</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="min-w-44">
            <Field label="Equipamiento">
              <select className="input" value={pickerEquipment}
                onChange={(e) => { setPickerEquipment(e.target.value); setPickerPage(0); }}>
                <option value="">Todo el equipamiento</option>
                {(pickerResults.data?.library.equipments ?? []).map((eq) => (
                  <option key={eq} value={eq}>{eq}</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="min-w-36">
            <Field label="Nivel">
              <select className="input" value={pickerLevel}
                onChange={(e) => { setPickerLevel(e.target.value); setPickerPage(0); }}>
                <option value="">Todos los niveles</option>
                {["Principiante", "Intermedio", "Avanzado"].map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </Field>
          </div>
          <button type="button" className="btn-ghost" onClick={() => setItems((l) => [...l, {
            exerciseId: null, exerciseName: "", dayLabel: l[l.length - 1]?.dayLabel ?? "Día 1",
            sets: "3", reps: "8-12", restSeconds: 90, notes: "", rir: "2",
          }])}>
            <Plus className="h-4 w-4" aria-hidden /> Ejercicio libre
          </button>
        </div>
        {pickerResults.isPending ? (
          <p className="mt-3 text-sm text-[var(--dim)]">Buscando en la biblioteca…</p>
        ) : pickerResults.error ? (
          <div className="mt-3">
            <ErrorBox message={`No se ha podido buscar en la biblioteca. ${errText(pickerResults.error)}`} />
            <button type="button" className="btn-ghost mt-3 !min-h-11" onClick={() => void pickerResults.refetch()}>
              Reintentar búsqueda
            </button>
          </div>
        ) : pickerResults.data?.exercises.length ? (
          <>
            <p className="mt-3 text-xs text-[var(--dim)]" role="status">
              {fmtNum(pickerTotal)} resultados · mostrando{" "}
              {fmtNum(pickerPage * PICKER_PAGE_SIZE + 1)}–
              {fmtNum(Math.min(pickerTotal, (pickerPage + 1) * PICKER_PAGE_SIZE))}
              {" "}· Página {pickerPage + 1} de {fmtNum(pickerPageCount)}
              {pickerResults.isFetching ? " · Actualizando…" : ""}
            </p>
            <ul className="mt-2 max-h-72 space-y-1.5 overflow-y-auto pr-1">
              {pickerResults.data.exercises.map((ex) => (
                <li key={ex.id}>
                  <button type="button" onClick={() => addFromLibrary(ex)}
                    aria-label={`Añadir ${ex.name} al plan`}
                    className="flex w-full items-center gap-3 rounded-lg border border-[var(--border)] px-3 py-2.5 text-left transition hover:border-[var(--accent)]">
                    <Plus className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold">{ex.name}</span>
                      <span className="block text-xs text-[var(--dim)]">
                        {ex.muscleGroup} · {ex.equipment} · {ex.level} · {ex.defaultSets} × {ex.defaultReps}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {pickerPageCount > 1 ? (
              <nav className="mt-3 flex items-center justify-between gap-3" aria-label="Paginación del selector de ejercicios">
                <button type="button" className="btn-ghost min-w-0 flex-1 !min-h-11 !px-3" disabled={pickerPage === 0}
                  onClick={() => setPickerPage((p) => Math.max(0, p - 1))}>
                  <ChevronLeft className="h-4 w-4" aria-hidden /> Anterior
                </button>
                <span className="whitespace-nowrap text-sm font-bold text-[var(--dim)]">
                  {pickerPage + 1} / {fmtNum(pickerPageCount)}
                </span>
                <button type="button" className="btn-ghost min-w-0 flex-1 !min-h-11 !px-3" disabled={pickerPage >= pickerPageCount - 1}
                  onClick={() => setPickerPage((p) => Math.min(pickerPageCount - 1, p + 1))}>
                  Siguiente <ChevronRight className="h-4 w-4" aria-hidden />
                </button>
              </nav>
            ) : null}
          </>
        ) : (
          <p className="mt-3 text-sm text-[var(--dim)]">
            Sin resultados para esa búsqueda. Prueba con menos palabras o crea un ejercicio libre.
          </p>
        )}
      </div>
      {items.length ? (
        <>
        <div className="mt-5 flex flex-wrap gap-2">
          {[...new Set(items.map((i) => i.dayLabel))].map((day) => (
            <button key={day} type="button" className="chip px-3.5 py-2 text-sm"
              aria-label={`Duplicar ${day}`}
              onClick={() => setItems((l) => [...l, ...l.filter((i) => i.dayLabel === day).map((i) => ({ ...i, dayLabel: `${day} (copia)` }))])}>
              <Copy className="h-3.5 w-3.5" aria-hidden /> Duplicar {day}
            </button>
          ))}
        </div>
        <ul className="mt-4 space-y-3">
          {items.map((item, idx) => (
            <li key={idx} className="rounded-[10px] border border-[var(--border)] bg-black/30 p-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Field label="Día / sesión">
                  <input {...FIELDS.saveTrainingPlan.items.dayLabel} className="input" value={item.dayLabel}
                    onChange={(e) => patchItem(idx, { dayLabel: e.target.value })} />
                </Field>
                <Field label="Ejercicio">
                  <input {...FIELDS.saveTrainingPlan.items.exerciseName} className="input" value={item.exerciseName}
                    onChange={(e) => patchItem(idx, { exerciseName: e.target.value })} />
                </Field>
                <Field label="Series">
                  <input {...FIELDS.saveTrainingPlan.items.sets} className="input" value={item.sets}
                    onChange={(e) => patchItem(idx, { sets: e.target.value })} />
                </Field>
                <Field label="Repeticiones">
                  <input {...FIELDS.saveTrainingPlan.items.reps} className="input" value={item.reps}
                    onChange={(e) => patchItem(idx, { reps: e.target.value })} />
                </Field>
                <Field label="RIR (reps en reserva)">
                  <input {...FIELDS.saveTrainingPlan.items.rir} className="input" value={item.rir}
                    onChange={(e) => patchItem(idx, { rir: e.target.value })} />
                </Field>
                <Field label="Descanso (segundos)">
                  <input {...FIELDS.saveTrainingPlan.items.restSeconds} className="input" value={item.restSeconds}
                    onChange={(e) => patchItem(idx, { restSeconds: Number(e.target.value) || 0 })} />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Indicaciones">
                    <input {...FIELDS.saveTrainingPlan.items.notes} className="input" value={item.notes}
                      onChange={(e) => patchItem(idx, { notes: e.target.value })} />
                  </Field>
                </div>
                <div className="flex items-end gap-2">
                  <button type="button" aria-label={`Subir ${item.exerciseName || "ejercicio"}`}
                    className="rounded-lg border border-[var(--border)] p-2.5 disabled:opacity-40" disabled={idx === 0}
                    onClick={() => setItems((l) => { const n = [...l]; const a = n[idx - 1]; const b = n[idx]; if (a && b) { n[idx - 1] = b; n[idx] = a; } return n; })}>
                    <ArrowUp className="h-4 w-4" aria-hidden />
                  </button>
                  <button type="button" aria-label={`Bajar ${item.exerciseName || "ejercicio"}`}
                    className="rounded-lg border border-[var(--border)] p-2.5 disabled:opacity-40" disabled={idx === items.length - 1}
                    onClick={() => setItems((l) => { const n = [...l]; const a = n[idx]; const b = n[idx + 1]; if (a && b) { n[idx] = b; n[idx + 1] = a; } return n; })}>
                    <ArrowDown className="h-4 w-4" aria-hidden />
                  </button>
                  <button type="button" className="btn-ghost flex-1 !min-h-11 text-[var(--danger)]"
                    aria-label={`Quitar ${item.exerciseName || "ejercicio"}`}
                    onClick={() => setItems((l) => l.filter((_, i) => i !== idx))}>
                    <Trash2 className="h-4 w-4" aria-hidden /> Quitar
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        </>
      ) : (
        <p className="mt-4 text-sm text-[var(--dim)]">
          Añade ejercicios desde la biblioteca o como ejercicio libre. Agrúpalos por día (Día 1, Día 2…).
        </p>
      )}
      <button type="submit" className="btn-primary mt-6" disabled={save.isPending}>
        <span>{save.isPending ? "Guardando…" : "Guardar plan"}</span>
      </button>
    </form>
  );
}


function PaymentsAdmin({ ctx, client, payments, servicePrice, onChange }: {
  ctx: Ctx; client: Client;
  payments: Array<{ id: string; amountEur: number; method: string; paidDate: string; periodStart: string; periodEnd: string; notes: string }>;
  servicePrice: number; onChange: () => void;
}) {
  const [form, setForm] = useState({
    amount: servicePrice ? String(servicePrice) : "", method: "transferencia" as "transferencia" | "efectivo" | "otro",
    paidDate: todayISO(), periodStart: todayISO(), periodEnd: client.endDate || "", notes: "",
  });
  const save = useMutation({
    mutationFn: () => api.savePayment({
      token: ctx.token, clientId: client.id,
      amountEur: Number(form.amount.replace(",", ".")) || 0,
      method: form.method, paidDate: form.paidDate,
      periodStart: form.periodStart, periodEnd: form.periodEnd, notes: form.notes,
    }),
    onSuccess: () => { ctx.done("Pago registrado y plan marcado como pagado."); onChange(); },
    onError: ctx.fail,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.deletePayment({ token: ctx.token, id }),
    onSuccess: () => { ctx.done("Pago eliminado."); onChange(); }, onError: ctx.fail,
  });
  const total = payments.reduce((s, x) => s + x.amountEur, 0);
  const left = daysUntil(client.endDate);
  return (
    <section>
      <h4 className="mb-3 flex items-center gap-2 font-display text-lg font-black uppercase italic">
        <Wallet className="h-5 w-5 text-[var(--accent)]" aria-hidden /> Pagos y renovación
      </h4>
      <div className="card p-5">
        <p className="flex flex-wrap items-center gap-2.5 text-sm">
          <StatusPill value={client.paymentStatus} map={PAYMENT_STATUS} />
          <span>{client.endDate ? `Plan hasta el ${fmtDate(client.endDate)}${left !== null ? (left < 0 ? ` (vencido hace ${-left} días)` : ` (quedan ${left} días)`) : ""}` : "Sin fecha de renovación"}</span>
          <span className="text-[var(--dim)]">· Total cobrado a este cliente: <strong className="text-[var(--accent)]">{fmtEur(total)}</strong></span>
        </p>
        <form className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
          <Field label="Importe (€) *">
            <input {...FIELDS.savePayment.amountEur} className="input" inputMode="decimal" required value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </Field>
          <Field label="Método">
            <select {...FIELDS.savePayment.method} className="input" value={form.method}
              onChange={(e) => setForm({ ...form, method: e.target.value as typeof form.method })}>
              <option value="transferencia">Transferencia bancaria</option>
              <option value="efectivo">Efectivo</option>
              <option value="otro">Otro</option>
            </select>
          </Field>
          <Field label="Fecha del pago">
            <input {...FIELDS.savePayment.paidDate} className="input" type="date" value={form.paidDate}
              onChange={(e) => setForm({ ...form, paidDate: e.target.value })} />
          </Field>
          <Field label="Periodo desde">
            <input {...FIELDS.savePayment.periodStart} className="input" type="date" value={form.periodStart}
              onChange={(e) => setForm({ ...form, periodStart: e.target.value })} />
          </Field>
          <Field label="Periodo hasta (renovación)">
            <input {...FIELDS.savePayment.periodEnd} className="input" type="date" value={form.periodEnd}
              onChange={(e) => setForm({ ...form, periodEnd: e.target.value })} />
          </Field>
          <Field label="Notas">
            <input {...FIELDS.savePayment.notes} className="input" value={form.notes} placeholder="Referencia, concepto…"
              onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
          <button type="submit" className="btn-primary !min-h-12 sm:col-span-2 lg:col-span-3" disabled={save.isPending}>
            <span>{save.isPending ? "Registrando…" : "Registrar pago"}</span>
          </button>
        </form>
        {payments.length ? (
          <ul className="mt-4 space-y-2">
            {payments.map((pay) => (
              <li key={pay.id} className="flex flex-wrap items-center gap-2.5 rounded-[10px] border border-[var(--border)] px-3.5 py-2.5 text-sm">
                <strong className="text-[var(--accent)]">{fmtEur(pay.amountEur)}</strong>
                <span>{pay.method === "transferencia" ? "Transferencia" : pay.method === "efectivo" ? "Efectivo" : "Otro"}</span>
                <span className="text-[var(--dim)]">{fmtDate(pay.paidDate)}
                  {pay.periodStart || pay.periodEnd ? ` · periodo ${pay.periodStart ? fmtDate(pay.periodStart) : "…"} → ${pay.periodEnd ? fmtDate(pay.periodEnd) : "…"}` : ""}
                  {pay.notes ? ` · ${pay.notes}` : ""}</span>
                <button type="button" aria-label="Eliminar pago"
                  className="ml-auto rounded-lg border border-[var(--border)] p-2 text-[var(--dim)] hover:text-[var(--danger)]"
                  onClick={() => remove.mutate(pay.id)}>
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="mt-4 text-sm text-[var(--dim)]">Sin pagos registrados todavía.</p>}
      </div>
    </section>
  );
}

function MessagesAdmin({ ctx, clientId, messages, onChange }: {
  ctx: Ctx; clientId: string;
  messages: Array<{ id: string; sender: string; body: string; createdAt: string }>;
  onChange: () => void;
}) {
  const [body, setBody] = useState("");
  const [bodyError, setBodyError] = useState("");
  const send = useMutation({
    mutationFn: () => api.sendMessage({ token: ctx.token, clientId, body: body.trim() }),
    onSuccess: () => { setBody(""); ctx.done("Mensaje enviado al cliente."); onChange(); },
    onError: ctx.fail,
  });
  return (
    <section>
      <h4 className="mb-3 flex items-center gap-2 font-display text-lg font-black uppercase italic">
        <Send className="h-5 w-5 text-[var(--accent)]" aria-hidden /> Mensajes con el cliente
      </h4>
      <div className="card p-5">
        {messages.length ? (
          <ul className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
            {messages.map((m) => (
              <li key={m.id} className={`max-w-[85%] rounded-[12px] px-4 py-3 text-sm leading-relaxed ${
                m.sender === "admin" ? "ml-auto bg-[rgba(255,212,0,.14)]" : "bg-black/40 border border-[var(--border)]"}`}>
                <p>{m.body}</p>
                <p className="mt-1 text-[11px] font-bold text-[var(--dim)]">
                  {m.sender === "admin" ? "Oscar" : "Cliente"} · {fmtDateTime(m.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-[var(--dim)]">Sin mensajes todavía. Escribe el primero.</p>}
        <form className="mt-4 flex gap-2" onSubmit={(e) => {
          e.preventDefault();
          if (!body.trim()) { setBodyError("Escribe un mensaje antes de enviarlo."); return; }
          setBodyError("");
          send.mutate();
        }}>
          <input {...FIELDS.sendMessage.body} className="input flex-1" value={body}
            placeholder="Escribe a tu cliente…" aria-label="Mensaje para el cliente"
            onChange={(e) => setBody(e.target.value)} />
          <button type="submit" className="btn-primary !min-h-12 shrink-0" disabled={send.isPending}>
            <span>Enviar</span>
          </button>
        </form>
        {bodyError ? <p role="alert" className="mt-2 text-sm font-semibold text-[var(--danger)]">{bodyError}</p> : null}
      </div>
    </section>
  );
}

function TemplatesAdmin({ ctx, clientId, onChange }: { ctx: Ctx; clientId: string; onChange: () => void }) {
  const templates = useQuery({
    queryKey: ["plan-templates"], queryFn: () => api.listTemplates({ token: ctx.token }),
  });
  const apply = useMutation({
    mutationFn: (templateId: string) => api.applyTemplate({ token: ctx.token, templateId, clientId }),
    onSuccess: () => { ctx.done("Plantilla aplicada: plan creado para el cliente."); onChange(); },
    onError: ctx.fail,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.deleteTemplate({ token: ctx.token, id }),
    onSuccess: () => { ctx.done("Plantilla eliminada."); void templates.refetch(); },
    onError: ctx.fail,
  });
  if (!templates.data?.templates.length) return null;
  return (
    <div className="card p-5">
      <p className="text-[13px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">
        Plantillas reutilizables
      </p>
      <ul className="mt-3 space-y-2">
        {templates.data.templates.map((tpl) => (
          <li key={tpl.id} className="flex flex-wrap items-center gap-2.5 text-sm">
            <strong>{tpl.title}</strong>
            <span className="text-[var(--dim)]">{tpl.itemCount} ejercicios</span>
            <span className="ml-auto flex gap-2">
              <button type="button" className="btn-ghost !min-h-10 !px-3 !py-1.5 text-[13px]"
                disabled={apply.isPending} onClick={() => apply.mutate(tpl.id)}>
                Asignar a este cliente
              </button>
              <button type="button" aria-label={`Eliminar plantilla ${tpl.title}`}
                className="rounded-lg border border-[var(--border)] p-2 text-[var(--dim)] hover:text-[var(--danger)]"
                onClick={() => remove.mutate(tpl.id)}>
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ClientDetail({
  ctx, clientId, services, onBack,
}: {
  ctx: Ctx; clientId: string; services: PublicSite["services"];
  onBack: () => void;
}) {
  const detail = useQuery({
    queryKey: ["client-detail", clientId],
    queryFn: () => api.getClientDetail({ token: ctx.token, clientId }),
  });
  const [editingClient, setEditingClient] = useState(false);
  const [planEditing, setPlanEditing] = useState<Plan | "new" | null>(null);
  const [nutritionEditing, setNutritionEditing] = useState<string | "new" | null>(null);
  const [nutritionForm, setNutritionForm] = useState({ title: "", guidelines: "", meals: "", active: true, calories: "", proteinG: "", carbsG: "", fatG: "" });
  const [checkForm, setCheckForm] = useState({ date: "", feedback: "" });
  const [progressForm, setProgressForm] = useState({ date: todayISO(), weight: "", waist: "", notes: "" });
  const [newPassword, setNewPassword] = useState("");
  const refreshDetail = () => { ctx.refresh(); void detail.refetch(); };

  const saveTemplate = useMutation({
    mutationFn: (planId: string) => api.saveTemplateFromPlan({ token: ctx.token, planId }),
    onSuccess: () => { ctx.done("Plan guardado como plantilla reutilizable."); refreshDetail(); },
    onError: ctx.fail,
  });
  const deletePlan = useMutation({
    mutationFn: (id: string) => api.deleteTrainingPlan({ token: ctx.token, id }),
    onSuccess: () => { ctx.done("Plan eliminado."); refreshDetail(); }, onError: ctx.fail,
  });
  const saveNutrition = useMutation({
    mutationFn: () => api.saveNutritionPlan({
      token: ctx.token, clientId,
      id: nutritionEditing === "new" ? null : nutritionEditing,
      title: nutritionForm.title.trim(), guidelines: nutritionForm.guidelines,
      meals: nutritionForm.meals, active: nutritionForm.active,
      calories: nutritionForm.calories ? Number(nutritionForm.calories) : null,
      proteinG: nutritionForm.proteinG ? Number(nutritionForm.proteinG) : null,
      carbsG: nutritionForm.carbsG ? Number(nutritionForm.carbsG) : null,
      fatG: nutritionForm.fatG ? Number(nutritionForm.fatG) : null,
    }),
    onSuccess: () => { ctx.done("Plan de nutrición guardado."); setNutritionEditing(null); refreshDetail(); },
    onError: ctx.fail,
  });
  const deleteNutrition = useMutation({
    mutationFn: (id: string) => api.deleteNutritionPlan({ token: ctx.token, id }),
    onSuccess: () => { ctx.done("Plan de nutrición eliminado."); refreshDetail(); }, onError: ctx.fail,
  });
  const saveCheck = useMutation({
    mutationFn: (args: { id: string | null; date: string; status: "pendiente" | "completada" | "cancelada"; feedback: string }) =>
      api.saveCheckIn({
        token: ctx.token, clientId, id: args.id, scheduledDate: args.date,
        status: args.status, coachFeedback: args.feedback,
      }),
    onSuccess: () => { ctx.done("Revisión guardada."); setCheckForm({ date: "", feedback: "" }); refreshDetail(); },
    onError: ctx.fail,
  });
  const deleteCheck = useMutation({
    mutationFn: (id: string) => api.deleteCheckIn({ token: ctx.token, id }),
    onSuccess: () => { ctx.done("Revisión eliminada."); refreshDetail(); }, onError: ctx.fail,
  });
  const addProgress = useMutation({
    mutationFn: () => api.adminAddProgress({
      token: ctx.token, clientId, date: progressForm.date,
      weightKg: progressForm.weight ? Number(progressForm.weight.replace(",", ".")) : null,
      waistCm: progressForm.waist ? Number(progressForm.waist.replace(",", ".")) : null,
      notes: progressForm.notes,
    }),
    onSuccess: () => { ctx.done("Medición registrada."); setProgressForm({ date: todayISO(), weight: "", waist: "", notes: "" }); refreshDetail(); },
    onError: ctx.fail,
  });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const deleteClient = useMutation({
    mutationFn: () => api.deleteClient({ token: ctx.token, clientId }),
    onSuccess: () => { ctx.done("Cliente eliminado por completo (cuenta y datos)."); onBack(); },
    onError: ctx.fail,
  });
  const resetPassword = useMutation({
    mutationFn: () => api.resetClientPassword({ token: ctx.token, clientId, newPassword }),
    onSuccess: () => { ctx.done("Contraseña temporal asignada. Pásasela al cliente."); setNewPassword(""); },
    onError: ctx.fail,
  });

  if (detail.isPending) return <Loading label="Cargando ficha del cliente…" />;
  if (detail.error || !detail.data) return <ErrorBox message={errText(detail.error)} />;
  const { client, bundle } = detail.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn-ghost" onClick={onBack}>← Todos los clientes</button>
        <h3 className="font-display text-2xl font-black uppercase italic">{client.fullName}</h3>
        {client.isTest ? <TestBadge /> : null}
        <StatusPill value={client.status} map={CLIENT_STATUS} />
      </div>
      <div className="card grid gap-3 p-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <p><span className="text-[var(--dim)]">Email:</span> <a className="font-bold text-[var(--accent)]" href={`mailto:${client.email}`}>{client.email}</a></p>
        <p><span className="text-[var(--dim)]">Teléfono:</span> {client.phone || "—"}</p>
        <p><span className="text-[var(--dim)]">Objetivo:</span> {client.goal || "—"}</p>
        <p><span className="text-[var(--dim)]">Acceso:</span> {client.profileId ? "Cuenta creada" : "Sin cuenta"}</p>
        <p><span className="text-[var(--dim)]">Inicio:</span> {client.startDate ? fmtDate(client.startDate) : "—"}</p>
        <p><span className="text-[var(--dim)]">Próxima revisión:</span> {client.nextCheckIn ? fmtDate(client.nextCheckIn) : "—"}</p>
        <p><span className="text-[var(--dim)]">Módulos:</span> {[client.moduleTraining && "Entrenamiento", client.moduleNutrition && "Nutrición"].filter(Boolean).join(" + ") || "Ninguno"}</p>
        <p><span className="text-[var(--dim)]">Sesiones:</span> {bundle.sessions.length} registradas</p>
        <p><span className="text-[var(--dim)]">Plan:</span> {services.find((s) => s.id === client.serviceId)?.name ?? "Sin asignar"}</p>
        <p><span className="text-[var(--dim)]">Renovación:</span> {client.endDate ? fmtDate(client.endDate) : "—"}</p>
        <p className="flex items-center gap-2"><span className="text-[var(--dim)]">Pago:</span> <StatusPill value={client.paymentStatus} map={PAYMENT_STATUS} /></p>
        {client.notes ? <p className="sm:col-span-2 lg:col-span-4"><span className="text-[var(--dim)]">Notas internas:</span> {client.notes}</p> : null}
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-ghost" onClick={() => setEditingClient((v) => !v)}>
          <Pencil className="h-4 w-4" aria-hidden /> Editar cliente
        </button>
        {client.phone ? (
          <a className="btn-ghost" href={`tel:${client.phone.replace(/\s/g, "")}`}>
            <Phone className="h-4 w-4" aria-hidden /> Llamar
          </a>
        ) : null}
        <a className="btn-ghost" href={`mailto:${client.email}`}>
          <Mail className="h-4 w-4" aria-hidden /> Escribir email
        </a>
        {confirmDelete ? (
          <>
            <button type="button" className="btn-primary" disabled={deleteClient.isPending}
              onClick={() => deleteClient.mutate()}>
              <span>Sí, eliminar cliente y todo lo suyo</span>
            </button>
            <button type="button" className="btn-ghost" onClick={() => setConfirmDelete(false)}>
              Cancelar
            </button>
          </>
        ) : (
          <button type="button" className="btn-ghost" onClick={() => setConfirmDelete(true)}>
            <Trash2 className="h-4 w-4 text-[var(--danger)]" aria-hidden /> Eliminar cliente
          </button>
        )}
      </div>
      {confirmDelete ? (
        <p role="alert" className="rounded-[10px] border border-[rgba(255,90,78,.45)] bg-[rgba(255,90,78,.08)] px-4 py-3 text-sm font-semibold">
          Esto borra su cuenta de acceso, planes, nutrición, sesiones, progreso y fotos,
          check-ins, mensajes, pagos y notificaciones. No se puede deshacer.
        </p>
      ) : null}
      {editingClient ? (
        <ClientForm ctx={{ ...ctx, refresh: refreshDetail }} initial={client} services={services}
          fromRequest={null} onClose={() => { setEditingClient(false); refreshDetail(); }} />
      ) : null}
      {client.profileId ? (
        <form className="card flex flex-wrap items-end gap-3 p-5"
          onSubmit={(e) => { e.preventDefault(); resetPassword.mutate(); }}>
          <div className="min-w-56 flex-1">
            <Field label="Nueva contraseña temporal para el cliente">
              <input {...FIELDS.resetClientPassword.newPassword} className="input" required value={newPassword}
                placeholder="Mínimo 8 caracteres"
                onChange={(e) => setNewPassword(e.target.value)} />
            </Field>
          </div>
          <button type="submit" className="btn-ghost" disabled={resetPassword.isPending}>
            Asignar contraseña
          </button>
        </form>
      ) : null}

      <PaymentsAdmin ctx={ctx} client={client} payments={bundle.payments}
        servicePrice={services.find((s) => s.id === client.serviceId)?.priceEur ?? 0}
        onChange={refreshDetail} />
      <MessagesAdmin ctx={ctx} clientId={clientId} messages={bundle.messages} onChange={refreshDetail} />

      {/* Entrenamiento */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h4 className="flex items-center gap-2 font-display text-lg font-black uppercase italic">
            <Dumbbell className="h-5 w-5 text-[var(--accent)]" aria-hidden /> Planes de entrenamiento
          </h4>
          <button type="button" className="btn-primary !min-h-11 !px-4 !py-2 text-[13px]"
            onClick={() => setPlanEditing("new")}>
            <span>Nuevo plan</span>
          </button>
        </div>
        {planEditing ? (
          <PlanEditor ctx={{ ...ctx, done: (m) => { ctx.done(m); refreshDetail(); } }}
            clientId={clientId} plan={planEditing === "new" ? null : planEditing}
            onClose={() => setPlanEditing(null)} />
        ) : null}
        <div className="mt-4"><TemplatesAdmin ctx={ctx} clientId={clientId} onChange={refreshDetail} /></div>
        <div className="mt-4 space-y-4">
          {bundle.plans.length ? bundle.plans.map((plan) => (
            <article key={plan.id} className="card p-5">
              <div className="flex flex-wrap items-center gap-3">
                <h5 className="font-display text-lg font-black uppercase italic">{plan.title}</h5>
                {plan.active ? <StatusPill value="activo" map={{ activo: "Activo" }} /> : <StatusPill value="inactivo" map={{ inactivo: "Inactivo" }} />}
                <span className="text-sm text-[var(--dim)]">{plan.items.length} ejercicios</span>
                <span className="ml-auto flex flex-wrap gap-2">
                  <button type="button" className="btn-ghost !min-h-10 !px-3 !py-1.5 text-[13px]"
                    onClick={() => saveTemplate.mutate(plan.id)}>
                    <Copy className="h-3.5 w-3.5" aria-hidden /> Guardar plantilla
                  </button>
                  <button type="button" className="btn-ghost !min-h-10 !px-3 !py-1.5 text-[13px]"
                    onClick={() => setPlanEditing(plan)}>
                    <Pencil className="h-3.5 w-3.5" aria-hidden /> Editar
                  </button>
                  <button type="button" aria-label={`Eliminar plan ${plan.title}`}
                    className="rounded-lg border border-[var(--border)] p-2.5 text-[var(--dim)] hover:text-[var(--danger)]"
                    onClick={() => deletePlan.mutate(plan.id)}>
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </span>
              </div>
              {plan.description ? <Paragraphs text={plan.description} className="mt-2 text-sm text-[var(--dim)]" /> : null}
              <ul className="mt-3 space-y-1.5 text-sm">
                {plan.items.map((i) => (
                  <li key={i.id} className="flex flex-wrap justify-between gap-2 border-b border-[var(--border)] pb-1.5 last:border-0">
                    <span><strong className="text-[var(--accent)]">{i.dayLabel}</strong> · {i.exerciseName}</span>
                    <span className="font-bold">{i.sets} × {i.reps}{i.rir ? ` · RIR ${i.rir}` : ""} · {i.restSeconds}s</span>
                  </li>
                ))}
              </ul>
            </article>
          )) : <Empty title="Sin planes" body="Crea el primer plan de entrenamiento de este cliente." />}
        </div>
      </section>

      {/* Nutrición */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h4 className="flex items-center gap-2 font-display text-lg font-black uppercase italic">
            <Salad className="h-5 w-5 text-[var(--accent)]" aria-hidden /> Nutrición
          </h4>
          <button type="button" className="btn-primary !min-h-11 !px-4 !py-2 text-[13px]"
            onClick={() => {
              setNutritionForm({ title: "", guidelines: "", meals: "", active: true, calories: "", proteinG: "", carbsG: "", fatG: "" });
              setNutritionEditing("new");
            }}>
            <span>Nuevo plan</span>
          </button>
        </div>
        {nutritionEditing ? (
          <form className="card p-6" onSubmit={(e) => { e.preventDefault(); saveNutrition.mutate(); }}>
            <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
              <Field label="Título *">
                <input {...FIELDS.saveNutritionPlan.title} className="input" required value={nutritionForm.title}
                  placeholder="Ej.: Fase de volumen · 2.800 kcal aprox."
                  onChange={(e) => setNutritionForm({ ...nutritionForm, title: e.target.value })} />
              </Field>
              <label className="flex items-end gap-2 pb-2 text-sm font-semibold">
                <input type="checkbox" className="h-5 w-5 accent-[#ffd400]" checked={nutritionForm.active}
                  onChange={(e) => setNutritionForm({ ...nutritionForm, active: e.target.checked })} />
                Activo
              </label>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Field label="Calorías / día">
                <input {...FIELDS.saveNutritionPlan.calories} className="input" inputMode="numeric" value={nutritionForm.calories}
                  onChange={(e) => setNutritionForm({ ...nutritionForm, calories: e.target.value })} />
              </Field>
              <Field label="Proteína (g)">
                <input {...FIELDS.saveNutritionPlan.proteinG} className="input" inputMode="numeric" value={nutritionForm.proteinG}
                  onChange={(e) => setNutritionForm({ ...nutritionForm, proteinG: e.target.value })} />
              </Field>
              <Field label="Carbohidratos (g)">
                <input {...FIELDS.saveNutritionPlan.carbsG} className="input" inputMode="numeric" value={nutritionForm.carbsG}
                  onChange={(e) => setNutritionForm({ ...nutritionForm, carbsG: e.target.value })} />
              </Field>
              <Field label="Grasas (g)">
                <input {...FIELDS.saveNutritionPlan.fatG} className="input" inputMode="numeric" value={nutritionForm.fatG}
                  onChange={(e) => setNutritionForm({ ...nutritionForm, fatG: e.target.value })} />
              </Field>
            </div>
            <div className="mt-4">
              <Field label="Pautas generales">
                <textarea {...FIELDS.saveNutritionPlan.guidelines} className="input min-h-24" value={nutritionForm.guidelines}
                  placeholder="Objetivo calórico, proteína, hidratación, suplementos acordados…"
                  onChange={(e) => setNutritionForm({ ...nutritionForm, guidelines: e.target.value })} />
              </Field>
            </div>
            <div className="mt-4">
              <Field label="Comidas (una por bloque, separa con línea en blanco)">
                <textarea {...FIELDS.saveNutritionPlan.meals} className="input min-h-32" value={nutritionForm.meals}
                  placeholder={"Desayuno: …\n\nComida: …\n\nCena: …"}
                  onChange={(e) => setNutritionForm({ ...nutritionForm, meals: e.target.value })} />
              </Field>
            </div>
            <div className="mt-5 flex gap-3">
              <button type="submit" className="btn-primary" disabled={saveNutrition.isPending}>
                <span>Guardar nutrición</span>
              </button>
              <button type="button" className="btn-ghost" onClick={() => setNutritionEditing(null)}>Cancelar</button>
            </div>
          </form>
        ) : null}
        <div className="mt-4 space-y-4">
          {bundle.nutrition.length ? bundle.nutrition.map((n) => (
            <article key={n.id} className="card p-5">
              <div className="flex flex-wrap items-center gap-3">
                <h5 className="font-display text-lg font-black uppercase italic">{n.title}</h5>
                {n.active ? <StatusPill value="activo" map={{ activo: "Activo" }} /> : null}
                <span className="ml-auto flex gap-2">
                  <button type="button" className="btn-ghost !min-h-10 !px-3 !py-1.5 text-[13px]"
                    onClick={() => {
                      setNutritionForm({ title: n.title, guidelines: n.guidelines, meals: n.meals, active: n.active, calories: n.calories?.toString() ?? "", proteinG: n.proteinG?.toString() ?? "", carbsG: n.carbsG?.toString() ?? "", fatG: n.fatG?.toString() ?? "" });
                      setNutritionEditing(n.id);
                    }}>
                    <Pencil className="h-3.5 w-3.5" aria-hidden /> Editar
                  </button>
                  <button type="button" aria-label={`Eliminar nutrición ${n.title}`}
                    className="rounded-lg border border-[var(--border)] p-2.5 text-[var(--dim)] hover:text-[var(--danger)]"
                    onClick={() => deleteNutrition.mutate(n.id)}>
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </span>
              </div>
              {n.calories || n.proteinG ? (
                <p className="mt-2 text-sm font-bold text-[var(--accent)]">
                  {[n.calories ? `${fmtNum(n.calories)} kcal` : "", n.proteinG ? `P ${n.proteinG} g` : "", n.carbsG ? `C ${n.carbsG} g` : "", n.fatG ? `G ${n.fatG} g` : ""].filter(Boolean).join(" · ")}
                </p>
              ) : null}
              {n.guidelines ? <Paragraphs text={n.guidelines} className="mt-2 text-sm text-[#d8dade]" /> : null}
              {n.meals ? <Paragraphs text={n.meals} className="mt-3 text-sm text-[var(--dim)]" /> : null}
            </article>
          )) : <Empty title="Sin plan de nutrición" body="Crea las pautas de nutrición de este cliente." />}
        </div>
      </section>

      {/* Revisiones */}
      <section>
        <h4 className="mb-3 flex items-center gap-2 font-display text-lg font-black uppercase italic">
          <CalendarCheck className="h-5 w-5 text-[var(--accent)]" aria-hidden /> Revisiones
        </h4>
        <form className="card flex flex-wrap items-end gap-3 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!checkForm.date) { ctx.fail(new Error("Elige la fecha de la próxima revisión.")); return; }
            saveCheck.mutate({ id: null, date: checkForm.date, status: "pendiente", feedback: "" });
          }}>
          <div className="min-w-48 flex-1">
            <Field label="Programar próxima revisión">
              <input {...FIELDS.saveCheckIn.scheduledDate} className="input" type="date" value={checkForm.date}
                onChange={(e) => setCheckForm({ ...checkForm, date: e.target.value })} />
            </Field>
          </div>
          <button type="submit" className="btn-primary !min-h-12" disabled={saveCheck.isPending}>
            <span>Programar</span>
          </button>
        </form>
        <div className="mt-4 space-y-4">
          {bundle.checkIns.length ? bundle.checkIns.map((c) => (
            <CheckInAdmin key={c.id} checkIn={c}
              onSave={(feedback) => saveCheck.mutate({
                id: c.id, date: c.scheduledDate,
                status: c.status === "pendiente" && !c.clientNotes ? "pendiente" : "completada",
                feedback,
              })}
              onDelete={() => deleteCheck.mutate(c.id)} />
          )) : <Empty title="Sin revisiones" body="Programa la primera revisión o espera a que el cliente envíe la suya." />}
        </div>
      </section>

      {/* Progreso y sesiones */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div>
          <h4 className="mb-3 font-display text-lg font-black uppercase italic">Progreso</h4>
          <form className="card p-5" onSubmit={(e) => { e.preventDefault(); addProgress.mutate(); }}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Fecha">
                <input {...FIELDS.adminAddProgress.date} className="input" type="date" value={progressForm.date}
                  onChange={(e) => setProgressForm({ ...progressForm, date: e.target.value })} />
              </Field>
              <Field label="Peso (kg)">
                <input {...FIELDS.adminAddProgress.weightKg} className="input" inputMode="decimal" value={progressForm.weight}
                  onChange={(e) => setProgressForm({ ...progressForm, weight: e.target.value })} />
              </Field>
              <Field label="Cintura (cm)">
                <input {...FIELDS.adminAddProgress.waistCm} className="input" inputMode="decimal" value={progressForm.waist}
                  onChange={(e) => setProgressForm({ ...progressForm, waist: e.target.value })} />
              </Field>
              <Field label="Notas">
                <input {...FIELDS.adminAddProgress.notes} className="input" value={progressForm.notes}
                  onChange={(e) => setProgressForm({ ...progressForm, notes: e.target.value })} />
              </Field>
            </div>
            <button type="submit" className="btn-ghost mt-4" disabled={addProgress.isPending}>
              Registrar medición
            </button>
          </form>
          <ul className="mt-4 space-y-2.5">
            {[...bundle.progress].reverse().slice(0, 10).map((p) => (
              <li key={p.id} className="card p-3.5 text-sm">
                <strong>{p.weightKg ? `${p.weightKg} kg` : "—"}</strong>
                {p.waistCm ? ` · cintura ${p.waistCm} cm` : ""}
                {p.chestCm ? ` · pecho ${p.chestCm}` : ""}{p.armCm ? ` · brazo ${p.armCm}` : ""}{p.thighCm ? ` · muslo ${p.thighCm}` : ""}
                <span className="text-[var(--dim)]"> · {fmtDate(p.date)}{p.notes ? ` · ${p.notes}` : ""}</span>
              </li>
            ))}
            {!bundle.progress.length ? <li className="text-sm text-[var(--dim)]">Sin mediciones todavía.</li> : null}
          </ul>
        </div>
        <div>
          <h4 className="mb-3 font-display text-lg font-black uppercase italic">Sesiones del cliente</h4>
          <ul className="space-y-2.5">
            {bundle.sessions.slice(0, 12).map((s) => (
              <li key={s.id} className="card p-3.5 text-sm">
                <strong>{s.title}</strong>
                <span className="text-[var(--dim)]">
                  {" "}· {fmtDate(s.date)}{s.durationMin ? ` · ${s.durationMin} min` : ""}{s.notes ? ` · ${s.notes}` : ""}
                </span>
              </li>
            ))}
            {!bundle.sessions.length ? <li className="text-sm text-[var(--dim)]">El cliente aún no ha registrado sesiones.</li> : null}
          </ul>
        </div>
      </section>
    </div>
  );
}

function CheckInAdmin({
  checkIn, onSave, onDelete,
}: {
  checkIn: { id: string; scheduledDate: string; status: string; clientNotes: string; coachFeedback: string; photoUrl: string | null; createdAt: string };
  onSave: (feedback: string) => void;
  onDelete: () => void;
}) {
  const [feedback, setFeedback] = useState(checkIn.coachFeedback);
  return (
    <article className="card p-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-bold">{checkIn.scheduledDate ? fmtDate(checkIn.scheduledDate) : fmtDateTime(checkIn.createdAt)}</span>
        <StatusPill value={checkIn.status}
          map={{ pendiente: "Pendiente", completada: "Recibida", cancelada: "Cancelada" }} />
        <button type="button" aria-label="Eliminar revisión"
          className="ml-auto rounded-lg border border-[var(--border)] p-2 text-[var(--dim)] hover:text-[var(--danger)]"
          onClick={onDelete}>
          <Trash2 className="h-4 w-4" aria-hidden />
        </button>
      </div>
      {checkIn.photoUrl ? (
        <img src={checkIn.photoUrl} alt="Foto de progreso del cliente" className="mt-3 max-h-72 rounded-[10px] border border-[var(--border)] object-contain" />
      ) : null}
      {checkIn.clientNotes ? (
        <div className="mt-3">
          <p className="text-[12px] font-black uppercase tracking-wider text-[var(--dim)]">Mensaje del cliente</p>
          <Paragraphs text={checkIn.clientNotes} className="mt-1 text-sm text-[#d8dade]" />
        </div>
      ) : (
        <p className="mt-3 text-sm text-[var(--dim)]">El cliente aún no ha enviado esta revisión.</p>
      )}
      <div className="mt-4">
        <Field label="Tu respuesta para el cliente">
          <textarea {...FIELDS.saveCheckIn.coachFeedback} className="input min-h-24" value={feedback}
            placeholder="Valoración, ajustes de plan, próximos pasos…"
            onChange={(e) => setFeedback(e.target.value)} />
        </Field>
      </div>
      <button type="button" className="btn-primary mt-4 !min-h-11" onClick={() => onSave(feedback)}>
        <span>Guardar respuesta</span>
      </button>
    </article>
  );
}

export function AdminPanel({ token, site }: { token: string; site: PublicSite }) {
  const qc = useQueryClient();
  const [tab, setTab] = useState("resumen");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedClient, setSelectedClient] = useState<string | null>(null);
  const [convertRequest, setConvertRequest] = useState<RequestRow | null>(null);
  const [creatingClient, setCreatingClient] = useState(false);
  const [requestFilter, setRequestFilter] = useState<string>("todas");
  const [search, setSearch] = useState("");

  const refresh = () => { void qc.invalidateQueries(); };
  const ctx: Ctx = {
    token,
    fail: (e) => { setNotice(""); setError(errText(e)); },
    done: (msg) => { setError(""); setNotice(msg); refresh(); },
    refresh,
  };
  const goTab = (t: string) => { setTab(t); setError(""); setNotice(""); };

  const dashboard = useQuery({
    queryKey: ["admin-dashboard"], queryFn: () => api.adminDashboard({ token }),
    enabled: tab === "resumen",
  });
  const requests = useQuery({
    queryKey: ["admin-requests"], queryFn: () => api.listRequests({ token, status: "todas" }),
    enabled: tab === "solicitudes" || tab === "resumen",
  });
  const clients = useQuery({
    queryKey: ["admin-clients"], queryFn: () => api.listClients({ token }),
    enabled: tab === "clientes",
  });
  const servicesAdmin = useQuery({
    queryKey: ["admin-services"], queryFn: () => api.listServicesAdmin({ token }),
    enabled: tab === "servicios" || tab === "clientes",
  });
  const testimonials = useQuery({
    queryKey: ["admin-testimonials"], queryFn: () => api.listTestimonialsAdmin({ token }),
    enabled: tab === "testimonios",
  });

  const markRead = useMutation({
    mutationFn: () => api.markNotificationsRead({ token }),
    onSuccess: () => ctx.done("Avisos marcados como leídos."), onError: ctx.fail,
  });

  const tabs = [
    { id: "resumen", label: "Resumen", icon: LayoutDashboard },
    { id: "solicitudes", label: "Solicitudes", icon: ClipboardList },
    { id: "clientes", label: "Clientes", icon: Users },
    { id: "servicios", label: "Planes y precios", icon: Package },
    { id: "ejercicios", label: "Ejercicios", icon: Dumbbell },
    { id: "testimonios", label: "Testimonios", icon: MessageSquareQuote },
    { id: "contenido", label: "Contenido y legal", icon: Settings2 },
    { id: "prueba", label: "Modo prueba TEST", icon: FlaskConical },
    { id: "cuenta", label: "Cuenta y traspaso", icon: KeyRound },
    { id: "produccion", label: "Producción", icon: Rocket },
  ];
  const allServices = servicesAdmin.data?.services ?? site.services;

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <SectionHead kicker="Panel de Oscar" title="Administración ON TRAINING"
        sub="Solicitudes, clientes, planes, servicios y contenido de la web, todo en un sitio." />
      <nav className="mb-7 flex flex-wrap gap-2" aria-label="Secciones del panel">
        {tabs.map((t) => (
          <button key={t.id} type="button" aria-pressed={tab === t.id}
            onClick={() => goTab(t.id)}
            className={`chip ${tab === t.id ? "chip-on" : ""} px-4 py-2.5 text-sm`}>
            <t.icon className="h-4 w-4" aria-hidden /> {t.label}
          </button>
        ))}
      </nav>
      {error ? <div className="mb-5"><ErrorBox message={error} /></div> : null}
      {notice ? <div className="mb-5"><OkBox message={notice} /></div> : null}

      {tab === "resumen" ? (
        dashboard.isPending ? <Loading label="Cargando resumen…" /> :
        dashboard.error || !dashboard.data ? <ErrorBox message={errText(dashboard.error)} /> : (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Clientes activos", value: String(dashboard.data.activeClients) },
                { label: "Solicitudes nuevas", value: String(dashboard.data.newRequests) },
                { label: "Ingresos del mes", value: fmtEur(dashboard.data.revenueMonthEur) },
                { label: "Pagos pendientes", value: String(dashboard.data.pendingPayments) },
                { label: "Check-ins por responder", value: String(dashboard.data.checkInsAwaitingReply) },
                { label: "Revisiones próximas", value: String(dashboard.data.upcomingCheckIns) },
                { label: "Ingresos totales", value: fmtEur(dashboard.data.revenueTotalEur) },
                { label: "Clientes totales", value: String(dashboard.data.totalClients) },
              ].map((s) => (
                <div key={s.label} className="card slash p-5">
                  <p className="text-[12px] font-black uppercase tracking-[0.18em] text-[var(--dim)]">{s.label}</p>
                  <p className="font-display mt-1.5 text-4xl font-black italic text-[var(--accent)]">{s.value}</p>
                </div>
              ))}
            </div>
            <div className="card p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-display text-lg font-black uppercase italic">
                  <Wallet className="h-5 w-5 text-[var(--accent)]" aria-hidden /> Ingresos últimos 6 meses
                </h3>
                {dashboard.data.testClients || dashboard.data.testRequests ? (
                  <button type="button" className="text-sm font-bold text-[var(--danger)] underline"
                    onClick={() => goTab("prueba")}>
                    Hay datos TEST ({dashboard.data.testClients} cliente, {dashboard.data.testRequests} solicitudes) · limpiar
                  </button>
                ) : (
                  <span className="text-sm font-semibold text-[var(--dim)]">Sin datos de prueba</span>
                )}
              </div>
              {(() => {
                const rows = dashboard.data.revenueByMonth;
                const max = Math.max(1, ...rows.map((r) => r.amountEur));
                const hasAny = rows.some((r) => r.amountEur > 0);
                return hasAny ? (
                  <div className="mt-5 flex items-end gap-3" role="img"
                    aria-label={`Ingresos por mes: ${rows.map((r) => `${r.month} ${fmtEur(r.amountEur)}`).join(", ")}`}>
                    {rows.map((r) => (
                      <div key={r.month} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                        <span className="text-xs font-black text-[var(--accent)]">{r.amountEur ? fmtEur(r.amountEur) : "0 €"}</span>
                        <div className="flex h-28 w-full items-end rounded-md bg-black/40">
                          <div className="w-full rounded-md bg-gradient-to-t from-[#8a7300] to-[var(--accent)]"
                            style={{ height: `${Math.max(4, (r.amountEur / max) * 100)}%` }} />
                        </div>
                        <span className="text-[11px] font-bold uppercase text-[var(--dim)]">
                          {new Date(`${r.month}-01T00:00:00`).toLocaleDateString("es-ES", { month: "short" })}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-[var(--dim)]">
                    Aún no hay pagos registrados. Cuando registres el primer pago manual de un cliente,
                    la gráfica se llenará sola. ¿Quieres ensayar?{" "}
                    <button type="button" className="font-bold text-[var(--accent)] underline"
                      onClick={() => goTab("prueba")}>
                      Usa el modo prueba TEST
                    </button>
                  </p>
                );
              })()}
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="card p-6">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="flex items-center gap-2 font-display text-lg font-black uppercase italic">
                    <Bell className="h-5 w-5 text-[var(--accent)]" aria-hidden /> Actividad reciente
                  </h3>
                  {dashboard.data.unreadNotifications ? (
                    <button type="button" className="text-sm font-bold text-[var(--accent)] underline"
                      onClick={() => markRead.mutate()}>
                      Marcar leídos ({dashboard.data.unreadNotifications})
                    </button>
                  ) : null}
                </div>
                {dashboard.data.notifications.length ? (
                  <ul className="mt-4 space-y-3">
                    {dashboard.data.notifications.slice(0, 10).map((n) => (
                      <li key={n.id} className={`rounded-[10px] border p-3.5 ${n.read ? "border-[var(--border)]" : "border-[rgba(255,212,0,.5)] bg-[rgba(255,212,0,.05)]"}`}>
                        <p className="text-sm font-bold">{n.title}
                          <span className="ml-2 text-xs font-semibold text-[var(--dim)]">{fmtDateTime(n.createdAt)}</span>
                        </p>
                        {n.body ? <p className="mt-1 text-sm text-[var(--dim)]">{n.body}</p> : null}
                      </li>
                    ))}
                  </ul>
                ) : <p className="mt-4 text-sm text-[var(--dim)]">Sin actividad todavía. Cuando llegue una solicitud, aparecerá aquí.</p>}
              </div>
              <div className="space-y-6">
                <div className="card p-6">
                  <h3 className="font-display text-lg font-black uppercase italic">Solicitudes recientes</h3>
                  {dashboard.data.recentRequests.length ? (
                    <ul className="mt-4 space-y-3">
                      {dashboard.data.recentRequests.map((r) => (
                        <li key={r.id} className="flex flex-wrap items-center gap-2.5 text-sm">
                          <strong>{r.fullName}</strong>
                          <span className="text-[var(--dim)]">{r.code} · {r.goal}</span>
                          <StatusPill value={r.status} map={REQUEST_STATUS} />
                        </li>
                      ))}
                    </ul>
                  ) : <p className="mt-4 text-sm text-[var(--dim)]">Aún no hay solicitudes. Comparte la web para empezar a recibirlas.</p>}
                  <button type="button" className="btn-ghost mt-5" onClick={() => goTab("solicitudes")}>
                    Ver todas las solicitudes
                  </button>
                </div>
                <div className="card p-6">
                  <h3 className="flex items-center gap-2 font-display text-lg font-black uppercase italic">
                    <Wallet className="h-5 w-5 text-[var(--accent)]" aria-hidden /> Renovaciones próximas
                  </h3>
                  {dashboard.data.renewals.length ? (
                    <ul className="mt-4 space-y-2.5 text-sm">
                      {dashboard.data.renewals.map((r) => {
                        const left = daysUntil(r.endDate);
                        return (
                          <li key={r.clientId} className="flex flex-wrap items-center gap-2.5">
                            <button type="button" className="font-bold text-[var(--accent)] underline"
                              onClick={() => { setSelectedClient(r.clientId); goTab("clientes"); }}>
                              {r.clientName}
                            </button>
                            <span className={left !== null && left <= 7 ? "font-black text-[var(--danger)]" : "text-[var(--dim)]"}>
                              {fmtDate(r.endDate)}{left !== null ? (left < 0 ? ` · vencido hace ${-left} d` : ` · en ${left} d`) : ""}
                            </span>
                            <StatusPill value={r.paymentStatus} map={PAYMENT_STATUS} />
                          </li>
                        );
                      })}
                    </ul>
                  ) : <p className="mt-4 text-sm text-[var(--dim)]">Sin renovaciones con fecha todavía.</p>}
                </div>
                <div className="card p-6">
                  <h3 className="font-display text-lg font-black uppercase italic">Revisiones próximas</h3>
                  {dashboard.data.upcoming.length ? (
                    <ul className="mt-4 space-y-2.5 text-sm">
                      {dashboard.data.upcoming.map((u) => (
                        <li key={u.id} className="flex flex-wrap justify-between gap-2">
                          <button type="button" className="font-bold text-[var(--accent)] underline"
                            onClick={() => { setSelectedClient(u.clientId); goTab("clientes"); }}>
                            {u.clientName}
                          </button>
                          <span className="text-[var(--dim)]">{u.scheduledDate ? fmtDate(u.scheduledDate) : "Sin fecha"}</span>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="mt-4 text-sm text-[var(--dim)]">No hay revisiones programadas.</p>}
                </div>
              </div>
            </div>
          </div>
        )
      ) : null}

      {tab === "solicitudes" ? (
        requests.isPending ? <Loading label="Cargando solicitudes…" /> :
        requests.error || !requests.data ? <ErrorBox message={errText(requests.error)} /> : (
          <div className="space-y-5">
            {convertRequest ? (
              <ClientForm ctx={ctx} initial={null} services={allServices}
                fromRequest={convertRequest}
                onClose={(id) => {
                  setConvertRequest(null);
                  if (id) { setSelectedClient(id); goTab("clientes"); }
                }} />
            ) : null}
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por estado">
              {["todas", "nueva", "contactada", "en_revision", "aceptada", "descartada"].map((s) => (
                <button key={s} type="button" aria-pressed={requestFilter === s}
                  onClick={() => setRequestFilter(s)}
                  className={`chip ${requestFilter === s ? "chip-on" : ""} px-3.5 py-2 text-sm`}>
                  {s === "todas" ? "Todas" : REQUEST_STATUS[s]} (
                  {requests.data.requests.filter((r) => s === "todas" || r.status === s).length})
                </button>
              ))}
            </div>
            {requests.data.requests.filter((r) => requestFilter === "todas" || r.status === requestFilter).length ? (
              requests.data.requests
                .filter((r) => requestFilter === "todas" || r.status === requestFilter)
                .map((r) => (
                  <RequestCard key={r.id} ctx={ctx} request={r}
                    onConvert={() => setConvertRequest(r)} />
                ))
            ) : (
              <Empty title="Sin solicitudes en este estado"
                body="Las solicitudes del formulario público aparecerán aquí al instante, con su código OT." />
            )}
          </div>
        )
      ) : null}

      {tab === "clientes" ? (
        selectedClient ? (
          <ClientDetail ctx={ctx} clientId={selectedClient} services={allServices}
            onBack={() => setSelectedClient(null)} />
        ) : clients.isPending ? <Loading label="Cargando clientes…" /> :
        clients.error || !clients.data ? <ErrorBox message={errText(clients.error)} /> : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="min-w-56 flex-1">
                <Field label="Buscar cliente">
                  <input className="input" value={search} placeholder="Nombre, email u objetivo…"
                    onChange={(e) => setSearch(e.target.value)} />
                </Field>
              </div>
              <button type="button" className="btn-primary !min-h-12"
                onClick={() => setCreatingClient((v) => !v)}>
                <span>Nuevo cliente</span>
                <UserPlus className="h-4 w-4" aria-hidden />
              </button>
            </div>
            {creatingClient ? (
              <ClientForm ctx={ctx} initial={null} services={allServices} fromRequest={null}
                onClose={(id) => { setCreatingClient(false); if (id) setSelectedClient(id); }} />
            ) : null}
            {clients.data.clients.filter((c) =>
              `${c.fullName} ${c.email} ${c.goal}`.toLowerCase().includes(search.toLowerCase()),
            ).length ? (
              <ul className="grid gap-4 md:grid-cols-2">
                {clients.data.clients
                  .filter((c) => `${c.fullName} ${c.email} ${c.goal}`.toLowerCase().includes(search.toLowerCase()))
                  .map((c) => (
                    <li key={c.id} className="card p-5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="font-display text-lg font-black uppercase italic">{c.fullName}</h3>
                        {c.isTest ? <TestBadge /> : null}
                        <StatusPill value={c.status} map={CLIENT_STATUS} />
                        <StatusPill value={c.paymentStatus} map={PAYMENT_STATUS} />
                      </div>
                      <p className="mt-1.5 text-sm text-[var(--dim)]">
                        {c.email}{c.goal ? ` · ${c.goal}` : ""}
                      </p>
                      <p className="mt-1 text-sm text-[var(--dim)]">
                        {c.nextCheckIn ? `Próxima revisión: ${fmtDate(c.nextCheckIn)}` : "Sin revisión programada"}
                        {" · "}{c.profileId ? "Con acceso" : "Sin cuenta"}
                        {c.endDate ? ` · Renueva: ${fmtDate(c.endDate)}` : ""}
                      </p>
                      <button type="button" className="btn-primary mt-4 !min-h-11 w-full"
                        onClick={() => setSelectedClient(c.id)}>
                        <span>Abrir ficha</span>
                      </button>
                    </li>
                  ))}
              </ul>
            ) : (
              <Empty title="Sin clientes todavía"
                body="Crea el primer cliente a mano o convierte una solicitud aceptada desde la pestaña Solicitudes." />
            )}
          </div>
        )
      ) : null}

      {tab === "servicios" ? (
        <ServicesAdmin ctx={ctx} services={servicesAdmin.data?.services ?? []}
          loading={servicesAdmin.isPending} />
      ) : null}
      {tab === "ejercicios" ? (
        <ExercisesAdmin ctx={ctx} />
      ) : null}
      {tab === "testimonios" ? (
        <TestimonialsAdmin ctx={ctx} testimonials={testimonials.data?.testimonials ?? []}
          loading={testimonials.isPending} />
      ) : null}
      {tab === "contenido" ? <ContentAdmin ctx={ctx} site={site} /> : null}
      {tab === "prueba" ? (
        <TestModeAdmin ctx={ctx}
          onOpenClient={(id) => { setSelectedClient(id); goTab("clientes"); }} />
      ) : null}
      {tab === "cuenta" ? <AccountAdmin ctx={ctx} /> : null}
      {tab === "produccion" ? <ProductionInfo /> : null}
    </section>
  );
}

function RequestCard({
  ctx, request, onConvert,
}: { ctx: Ctx; request: RequestRow; onConvert: () => void }) {
  const [status, setStatus] = useState(request.status);
  const [notes, setNotes] = useState(request.adminNotes);
  const update = useMutation({
    mutationFn: () => api.updateRequest({ token: ctx.token, id: request.id, status, adminNotes: notes }),
    onSuccess: () => ctx.done(`Solicitud ${request.code} actualizada.`), onError: ctx.fail,
  });
  const remove = useMutation({
    mutationFn: () => api.deleteRequest({ token: ctx.token, id: request.id }),
    onSuccess: () => ctx.done(`Solicitud ${request.code} eliminada.`), onError: ctx.fail,
  });
  const dirty = status !== request.status || notes !== request.adminNotes;
  return (
    <article className="card p-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <h3 className="font-display text-lg font-black uppercase italic">{request.fullName}</h3>
        {request.isTest ? <TestBadge /> : null}
        <span className="rounded bg-[rgba(255,212,0,.12)] px-2 py-1 text-xs font-black text-[var(--accent)]">
          {request.code}
        </span>
        <StatusPill value={request.status} map={REQUEST_STATUS} />
        <span className="text-sm text-[var(--dim)]">{fmtDateTime(request.createdAt)}</span>
      </div>
      <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
        <div><dt className="inline text-[var(--dim)]">Email: </dt>
          <dd className="inline"><a className="font-bold text-[var(--accent)]" href={`mailto:${request.email}`}>{request.email}</a></dd></div>
        <div><dt className="inline text-[var(--dim)]">Teléfono: </dt>
          <dd className="inline">{request.phone
            ? <a className="font-bold text-[var(--accent)]" href={`tel:${request.phone.replace(/\s/g, "")}`}>{request.phone}</a>
            : "—"}</dd></div>
        <div><dt className="inline text-[var(--dim)]">Edad: </dt><dd className="inline">{request.age ?? "—"}</dd></div>
        <div><dt className="inline text-[var(--dim)]">Objetivo: </dt><dd className="inline font-semibold">{request.goal}</dd></div>
        <div><dt className="inline text-[var(--dim)]">Experiencia: </dt><dd className="inline">{request.experience || "—"}</dd></div>
        <div><dt className="inline text-[var(--dim)]">Disponibilidad: </dt><dd className="inline">{request.availability || "—"}</dd></div>
        <div><dt className="inline text-[var(--dim)]">Lugar: </dt><dd className="inline">{request.place || "—"}</dd></div>
        <div><dt className="inline text-[var(--dim)]">Plan: </dt><dd className="inline font-semibold">{request.serviceName || "A aconsejar"}</dd></div>
      </dl>
      {request.health ? (
        <p className="mt-3 rounded-[10px] border border-[rgba(255,212,0,.35)] bg-black/30 p-3.5 text-sm leading-relaxed text-[#d8dade]">
          <strong className="text-[var(--accent)]">Salud / limitaciones:</strong> {request.health}
        </p>
      ) : null}
      {request.extra ? (
        <p className="mt-3 rounded-[10px] bg-black/30 p-3.5 text-sm leading-relaxed text-[#d8dade]">
          «{request.extra}»
        </p>
      ) : null}
      <div className="mt-4 grid gap-3 sm:grid-cols-[200px_1fr]">
        <Field label="Estado">
          <select {...FIELDS.updateRequest.status} className="input" value={status}
            onChange={(e) => setStatus(e.target.value as RequestRow["status"])}>
            {Object.entries(REQUEST_STATUS).map(([v, label]) => (
              <option key={v} value={v}>{label}</option>
            ))}
          </select>
        </Field>
        <Field label="Notas internas">
          <input {...FIELDS.updateRequest.adminNotes} className="input" value={notes} placeholder="Contactado por WhatsApp, pendiente de llamada…"
            onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </div>
      <div className="mt-4 flex flex-wrap gap-2.5">
        <button type="button" className="btn-primary !min-h-11" disabled={!dirty || update.isPending}
          onClick={() => update.mutate()}>
          <span>Guardar</span>
        </button>
        <button type="button" className="btn-ghost !min-h-11" onClick={onConvert}>
          <UserPlus className="h-4 w-4" aria-hidden /> Convertir en cliente
        </button>
        <a className="btn-ghost !min-h-11"
          href={`mailto:${request.email}?subject=${encodeURIComponent(`Tu solicitud ON TRAINING ${request.code}`)}`}>
          <Mail className="h-4 w-4" aria-hidden /> Contactar
        </a>
        <button type="button" aria-label={`Eliminar solicitud ${request.code}`}
          className="rounded-[10px] border border-[var(--border)] px-3 text-[var(--dim)] hover:text-[var(--danger)]"
          onClick={() => remove.mutate()}>
          <Trash2 className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </article>
  );
}

function ServicesAdmin({
  ctx, services, loading,
}: { ctx: Ctx; services: PublicSite["services"]; loading: boolean }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [form, setForm] = useState({
    name: "", tagline: "", description: "", includes: "", priceLabel: "",
    priceEur: "", durationMonths: "", active: true, sortOrder: 0,
  });
  const save = useMutation({
    mutationFn: () => api.saveService({
      token: ctx.token, id: editing === "new" ? null : editing,
      name: form.name.trim(), tagline: form.tagline.trim(), description: form.description,
      includes: form.includes, priceLabel: form.priceLabel.trim(),
      priceEur: Number(form.priceEur.replace(",", ".")) || 0,
      durationMonths: Number(form.durationMonths) || 0,
      active: form.active, sortOrder: form.sortOrder,
    }),
    onSuccess: () => { ctx.done("Servicio guardado. Ya se ve así en la web y en el formulario."); setEditing(null); },
    onError: ctx.fail,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.deleteService({ token: ctx.token, id }),
    onSuccess: () => ctx.done("Servicio eliminado."), onError: ctx.fail,
  });
  if (loading) return <Loading label="Cargando servicios…" />;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-[var(--dim)]">
          Los planes activos aparecen en la web pública con su precio, €/mes y ahorro, y como opciones del formulario.
          Precios reales de Oscar: 70 €/1 mes · 180 €/3 meses · 350 €/6 meses · 500 €/1 año.
        </p>
        <button type="button" className="btn-primary !min-h-12"
          onClick={() => {
            setForm({ name: "", tagline: "", description: "", includes: "", priceLabel: "", priceEur: "", durationMonths: "", active: true, sortOrder: services.length });
            setEditing("new");
          }}>
          <span>Nuevo servicio</span><Plus className="h-4 w-4" aria-hidden />
        </button>
      </div>
      {editing ? (
        <form className="card p-6" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
          <h3 className="font-display text-lg font-black uppercase italic">
            {editing === "new" ? "Nuevo servicio" : "Editar servicio"}
          </h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Nombre *">
              <input {...FIELDS.saveService.name} className="input" required value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Frase corta">
              <input {...FIELDS.saveService.tagline} className="input" value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
            </Field>
            <Field label="Precio total (€)" hint="Planes reales: 70 / 180 / 350 / 500.">
              <input {...FIELDS.saveService.priceEur} className="input" inputMode="decimal" value={form.priceEur}
                onChange={(e) => setForm({ ...form, priceEur: e.target.value })} />
            </Field>
            <Field label="Duración (meses)" hint="1, 3, 6 o 12. Calcula €/mes y ahorro.">
              <input {...FIELDS.saveService.durationMonths} className="input" inputMode="numeric" value={form.durationMonths}
                onChange={(e) => setForm({ ...form, durationMonths: e.target.value })} />
            </Field>
            <Field label="Precio (texto libre, opcional)">
              <input {...FIELDS.saveService.priceLabel} className="input" value={form.priceLabel}
                onChange={(e) => setForm({ ...form, priceLabel: e.target.value })} />
            </Field>
            <Field label="Orden">
              <input {...FIELDS.saveService.sortOrder} className="input" value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) || 0 })} />
            </Field>
          </div>
          <div className="mt-4">
            <Field label="Descripción">
              <textarea {...FIELDS.saveService.description} className="input min-h-24" value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
          </div>
          <div className="mt-4">
            <Field label="Qué incluye (una línea por punto)">
              <textarea {...FIELDS.saveService.includes} className="input min-h-24" value={form.includes}
                onChange={(e) => setForm({ ...form, includes: e.target.value })} />
            </Field>
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" className="h-5 w-5 accent-[#ffd400]" checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })} />
            Activo y visible en la web
          </label>
          <div className="mt-5 flex gap-3">
            <button type="submit" className="btn-primary" disabled={save.isPending}>
              <span>Guardar servicio</span>
            </button>
            <button type="button" className="btn-ghost" onClick={() => setEditing(null)}>Cancelar</button>
          </div>
        </form>
      ) : null}
      {services.length ? services.map((s) => (
        <article key={s.id} className="card flex flex-wrap items-center gap-3 p-5">
          <div className="min-w-52 flex-1">
            <h3 className="font-display text-lg font-black uppercase italic">{s.name}</h3>
            <p className="text-sm text-[var(--dim)]">
              {s.tagline || "Sin frase corta"} · {s.priceEur ? `${fmtEur(s.priceEur)} / ${s.durationMonths} ${s.durationMonths === 1 ? "mes" : "meses"}` : s.priceLabel || "Precio a consultar"}
            </p>
          </div>
          <StatusPill value={s.active ? "activo" : "inactivo"}
            map={{ activo: "Visible", inactivo: "Oculto" }} />
          <button type="button" className="btn-ghost !min-h-11"
            onClick={() => {
              setForm({
                name: s.name, tagline: s.tagline, description: s.description,
                includes: s.includes, priceLabel: s.priceLabel,
                priceEur: s.priceEur ? String(s.priceEur) : "",
                durationMonths: s.durationMonths ? String(s.durationMonths) : "",
                active: s.active, sortOrder: s.sortOrder,
              });
              setEditing(s.id);
            }}>
            <Pencil className="h-4 w-4" aria-hidden /> Editar
          </button>
          <button type="button" aria-label={`Eliminar servicio ${s.name}`}
            className="rounded-[10px] border border-[var(--border)] p-3 text-[var(--dim)] hover:text-[var(--danger)]"
            onClick={() => remove.mutate(s.id)}>
            <Trash2 className="h-4 w-4" aria-hidden />
          </button>
        </article>
      )) : <Empty title="Sin servicios" body="Crea el primer servicio para que aparezca en la web." />}
    </div>
  );
}

const EXERCISE_PAGE_SIZE = 48;
const EXERCISE_LEVELS = ["Principiante", "Intermedio", "Avanzado"] as const;

function ExercisesAdmin({ ctx }: { ctx: Ctx }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  const [equipment, setEquipment] = useState("");
  const [level, setLevel] = useState("");
  const [page, setPage] = useState(0);
  const [form, setForm] = useState({
    name: "", muscleGroup: "", equipment: "", level: "Intermedio" as typeof EXERCISE_LEVELS[number],
    defaultSets: "3", defaultReps: "8-12", restSeconds: 90, instructions: "",
  });
  const search = useQuery({
    queryKey: ["admin-exercises", query, group, equipment, level, page],
    queryFn: () => api.searchExercises({
      token: ctx.token, query, muscleGroup: group, equipment, level,
      limit: EXERCISE_PAGE_SIZE, offset: page * EXERCISE_PAGE_SIZE,
    }),
    placeholderData: (previous) => previous,
  });
  const save = useMutation({
    mutationFn: () => api.saveExercise({
      token: ctx.token, id: editing === "new" ? null : editing,
      name: form.name.trim(), muscleGroup: form.muscleGroup.trim(),
      equipment: form.equipment.trim(), level: form.level,
      defaultSets: form.defaultSets, defaultReps: form.defaultReps,
      restSeconds: form.restSeconds, instructions: form.instructions,
    }),
    onSuccess: () => { ctx.done("Ejercicio guardado en la biblioteca."); setEditing(null); },
    onError: ctx.fail,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.deleteExercise({ token: ctx.token, id }),
    onSuccess: () => ctx.done("Ejercicio eliminado."), onError: ctx.fail,
  });

  const library = search.data?.library;
  const total = search.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / EXERCISE_PAGE_SIZE));
  const resetPage = () => setPage(0);

  return (
    <div className="space-y-5">
      <div className="card slash p-5">
        <p className="font-display text-2xl font-black uppercase italic">
          {library ? fmtNum(library.total) : "…"} ejercicios
          <span className="ml-2 text-base text-[var(--accent)]">
            {library ? `${library.groups.length} grupos musculares` : ""}
          </span>
        </p>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[var(--dim)]">
          Catálogo completo por grupo muscular, equipamiento y nivel, listo para construir
          planes. Puedes editar cualquier ejercicio y añadir los tuyos propios.
        </p>
        {library ? (
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filtrar por grupo muscular">
            <button type="button" aria-pressed={group === ""}
              onClick={() => { setGroup(""); resetPage(); }}
              className={`chip ${group === "" ? "chip-on" : ""}`}>
              Todos ({fmtNum(library.total)})
            </button>
            {library.groups.map((g) => (
              <button key={g.name} type="button" aria-pressed={group === g.name}
                onClick={() => { setGroup(group === g.name ? "" : g.name); resetPage(); }}
                className={`chip ${group === g.name ? "chip-on" : ""}`}>
                {g.name} ({fmtNum(g.count)})
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1">
          <Field label="Buscar ejercicio">
            <input {...FIELDS.searchExercises.query} className="input" value={query} placeholder="Press banca, jalón neutro, búlgara…"
              onChange={(e) => { setQuery(e.target.value); resetPage(); }} />
          </Field>
        </div>
        <div className="min-w-44">
          <Field label="Equipamiento">
            <select className="input" value={equipment}
              onChange={(e) => { setEquipment(e.target.value); resetPage(); }}>
              <option value="">Todo el equipamiento</option>
              {(library?.equipments ?? []).map((eq) => (
                <option key={eq} value={eq}>{eq}</option>
              ))}
            </select>
          </Field>
        </div>
        <div className="min-w-40">
          <Field label="Nivel">
            <select className="input" value={level}
              onChange={(e) => { setLevel(e.target.value); resetPage(); }}>
              <option value="">Todos los niveles</option>
              {EXERCISE_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </Field>
        </div>
        <button type="button" className="btn-primary !min-h-12"
          onClick={() => {
            setForm({
              name: "", muscleGroup: group, equipment: "", level: "Intermedio",
              defaultSets: "3", defaultReps: "8-12", restSeconds: 90, instructions: "",
            });
            setEditing("new");
          }}>
          <span>Nuevo ejercicio</span><Plus className="h-4 w-4" aria-hidden />
        </button>
      </div>

      {editing ? (
        <form className="card p-6" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
          <h3 className="font-display text-lg font-black uppercase italic">
            {editing === "new" ? "Nuevo ejercicio propio" : "Editar ejercicio"}
          </h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Nombre *">
              <input {...FIELDS.saveExercise.name} className="input" required value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Grupo muscular">
              <input {...FIELDS.saveExercise.muscleGroup} className="input" value={form.muscleGroup}
                list="on-training-muscle-groups"
                onChange={(e) => setForm({ ...form, muscleGroup: e.target.value })} />
              <datalist id="on-training-muscle-groups">
                {(library?.groups ?? []).map((g) => <option key={g.name} value={g.name} />)}
              </datalist>
            </Field>
            <Field label="Equipamiento">
              <input {...FIELDS.saveExercise.equipment} className="input" value={form.equipment}
                list="on-training-equipment"
                onChange={(e) => setForm({ ...form, equipment: e.target.value })} />
              <datalist id="on-training-equipment">
                {(library?.equipments ?? []).map((eq) => <option key={eq} value={eq} />)}
              </datalist>
            </Field>
            <Field label="Nivel">
              <select {...FIELDS.saveExercise.level} className="input" value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value as typeof form.level })}>
                {EXERCISE_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </Field>
            <Field label="Series por defecto">
              <input {...FIELDS.saveExercise.defaultSets} className="input" value={form.defaultSets}
                onChange={(e) => setForm({ ...form, defaultSets: e.target.value })} />
            </Field>
            <Field label="Repeticiones por defecto">
              <input {...FIELDS.saveExercise.defaultReps} className="input" value={form.defaultReps}
                onChange={(e) => setForm({ ...form, defaultReps: e.target.value })} />
            </Field>
            <Field label="Descanso (segundos)">
              <input {...FIELDS.saveExercise.restSeconds} className="input" value={form.restSeconds}
                onChange={(e) => setForm({ ...form, restSeconds: Number(e.target.value) || 0 })} />
            </Field>
          </div>
          <div className="mt-4">
            <Field label="Indicaciones técnicas">
              <textarea {...FIELDS.saveExercise.instructions} className="input min-h-20" value={form.instructions}
                onChange={(e) => setForm({ ...form, instructions: e.target.value })} />
            </Field>
          </div>
          <div className="mt-5 flex gap-3">
            <button type="submit" className="btn-primary" disabled={save.isPending}>
              <span>Guardar ejercicio</span>
            </button>
            <button type="button" className="btn-ghost" onClick={() => setEditing(null)}>Cancelar</button>
          </div>
        </form>
      ) : null}

      {search.isPending ? (
        <Loading label="Cargando biblioteca de ejercicios…" />
      ) : search.error || !search.data ? (
        <ErrorBox message={errText(search.error)} />
      ) : search.data.exercises.length ? (
        <>
          <p className="text-sm text-[var(--dim)]" role="status">
            Mostrando {fmtNum(page * EXERCISE_PAGE_SIZE + 1)}–
            {fmtNum(Math.min(total, (page + 1) * EXERCISE_PAGE_SIZE))} de{" "}
            {fmtNum(total)} ejercicios
            {group ? ` en ${group}` : ""}
            {search.isFetching ? " · actualizando…" : ""}
          </p>
          <ul className="grid gap-3 md:grid-cols-2">
            {search.data.exercises.map((e) => (
              <li key={e.id} className="card flex items-start gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-bold leading-snug">{e.name}</p>
                  <p className="mt-1 text-[13px] text-[var(--dim)]">
                    {e.muscleGroup}{e.equipment ? ` · ${e.equipment}` : ""} · {e.level}
                    {" · "}{e.defaultSets} × {e.defaultReps} · {e.restSeconds}s
                  </p>
                  {e.instructions ? (
                    <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[var(--dim)]">
                      {e.instructions}
                    </p>
                  ) : null}
                  <span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[11px] font-black uppercase tracking-wide ${
                    e.source === "propio"
                      ? "bg-[var(--accent)] text-black"
                      : "border border-[#3a3b41] text-[var(--dim)]"
                  }`}>
                    {e.source === "propio" ? "Propio" : "Catálogo"}
                  </span>
                </div>
                <button type="button" aria-label={`Editar ${e.name}`}
                  className="rounded-lg border border-[var(--border)] p-2.5"
                  onClick={() => {
                    setForm({
                      name: e.name, muscleGroup: e.muscleGroup, equipment: e.equipment,
                      level: (EXERCISE_LEVELS as readonly string[]).includes(e.level)
                        ? (e.level as typeof form.level) : "Intermedio",
                      defaultSets: e.defaultSets, defaultReps: e.defaultReps,
                      restSeconds: e.restSeconds, instructions: e.instructions,
                    });
                    setEditing(e.id);
                  }}>
                  <Pencil className="h-4 w-4" aria-hidden />
                </button>
                <button type="button" aria-label={`Eliminar ${e.name}`}
                  className="rounded-lg border border-[var(--border)] p-2.5 text-[var(--dim)] hover:text-[var(--danger)]"
                  onClick={() => remove.mutate(e.id)}>
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
          <nav className="flex flex-wrap items-center justify-center gap-3" aria-label="Paginación de ejercicios">
            <button type="button" className="btn-ghost !min-h-11" disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}>
              <ChevronLeft className="h-4 w-4" aria-hidden /> Anterior
            </button>
            <span className="text-sm font-bold">
              Página {fmtNum(page + 1)} de {fmtNum(pageCount)}
            </span>
            <button type="button" className="btn-ghost !min-h-11" disabled={page + 1 >= pageCount}
              onClick={() => setPage((p) => p + 1)}>
              Siguiente <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
          </nav>
        </>
      ) : (
        <Empty title="Sin resultados"
          body="Prueba con menos palabras, cambia los filtros o crea el ejercicio como propio." />
      )}
    </div>
  );
}

function TestimonialsAdmin({
  ctx, testimonials, loading,
}: {
  ctx: Ctx;
  testimonials: Array<{ id: string; author: string; roleLabel: string; text: string; status: "borrador" | "aprobado" | "publicado"; sortOrder: number }>;
  loading: boolean;
}) {
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [form, setForm] = useState({
    author: "", roleLabel: "", text: "",
    status: "borrador" as "borrador" | "aprobado" | "publicado", sortOrder: 0,
  });
  const save = useMutation({
    mutationFn: () => api.saveTestimonial({
      token: ctx.token, id: editing === "new" ? null : editing,
      author: form.author.trim(), roleLabel: form.roleLabel.trim(),
      text: form.text.trim(), status: form.status, sortOrder: form.sortOrder,
    }),
    onSuccess: () => { ctx.done("Testimonio guardado."); setEditing(null); },
    onError: ctx.fail,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.deleteTestimonial({ token: ctx.token, id }),
    onSuccess: () => ctx.done("Testimonio eliminado."), onError: ctx.fail,
  });
  if (loading) return <Loading label="Cargando testimonios…" />;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-[var(--dim)]">
          Solo se publican en la web los testimonios en estado «Publicado».
          Añade únicamente testimonios reales con autorización del cliente.
        </p>
        <button type="button" className="btn-primary !min-h-12"
          onClick={() => {
            setForm({ author: "", roleLabel: "", text: "", status: "borrador", sortOrder: testimonials.length });
            setEditing("new");
          }}>
          <span>Nuevo testimonio</span><Plus className="h-4 w-4" aria-hidden />
        </button>
      </div>
      {editing ? (
        <form className="card p-6" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre del cliente *">
              <input {...FIELDS.saveTestimonial.author} className="input" required value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })} />
            </Field>
            <Field label="Contexto (ej.: cliente de asesoría online)">
              <input {...FIELDS.saveTestimonial.roleLabel} className="input" value={form.roleLabel}
                onChange={(e) => setForm({ ...form, roleLabel: e.target.value })} />
            </Field>
            <Field label="Estado">
              <select {...FIELDS.saveTestimonial.status} className="input" value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as typeof form.status })}>
                <option value="borrador">Borrador</option>
                <option value="aprobado">Aprobado</option>
                <option value="publicado">Publicado en la web</option>
              </select>
            </Field>
            <Field label="Orden">
              <input {...FIELDS.saveTestimonial.sortOrder} className="input" value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) || 0 })} />
            </Field>
          </div>
          <div className="mt-4">
            <Field label="Testimonio (tal y como lo escribió el cliente) *">
              <textarea {...FIELDS.saveTestimonial.text} className="input min-h-28" required value={form.text}
                onChange={(e) => setForm({ ...form, text: e.target.value })} />
            </Field>
          </div>
          <div className="mt-5 flex gap-3">
            <button type="submit" className="btn-primary" disabled={save.isPending}>
              <span>Guardar testimonio</span>
            </button>
            <button type="button" className="btn-ghost" onClick={() => setEditing(null)}>Cancelar</button>
          </div>
        </form>
      ) : null}
      {testimonials.length ? testimonials.map((t) => (
        <article key={t.id} className="card p-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <strong>{t.author}</strong>
            {t.roleLabel ? <span className="text-sm text-[var(--dim)]">{t.roleLabel}</span> : null}
            <StatusPill value={t.status} map={TESTIMONIAL_STATUS} />
            <span className="ml-auto flex gap-2">
              <button type="button" className="btn-ghost !min-h-10 !px-3 !py-1.5 text-[13px]"
                onClick={() => {
                  setForm({ author: t.author, roleLabel: t.roleLabel, text: t.text, status: t.status, sortOrder: t.sortOrder });
                  setEditing(t.id);
                }}>
                <Pencil className="h-3.5 w-3.5" aria-hidden /> Editar
              </button>
              <button type="button" aria-label={`Eliminar testimonio de ${t.author}`}
                className="rounded-lg border border-[var(--border)] p-2.5 text-[var(--dim)] hover:text-[var(--danger)]"
                onClick={() => remove.mutate(t.id)}>
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </span>
          </div>
          <p className="mt-2 text-[15px] leading-relaxed text-[#d8dade]">«{t.text}»</p>
        </article>
      )) : (
        <Empty title="Sin testimonios"
          body="En la web se muestra «Próximamente» hasta que publiques el primer testimonio autorizado." />
      )}
    </div>
  );
}

function ContentAdmin({ ctx, site }: { ctx: Ctx; site: PublicSite }) {
  const adminContent = useQuery({
    queryKey: ["admin-content"], queryFn: () => api.getSiteContentAdmin({ token: ctx.token }),
  });
  const [form, setForm] = useState<Record<string, string>>({ ...site.content });
  const [loadedAdmin, setLoadedAdmin] = useState(false);
  if (adminContent.data && !loadedAdmin) {
    setLoadedAdmin(true);
    setForm({ ...adminContent.data.content });
  }
  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const save = useMutation({
    mutationFn: () => api.saveSiteContent({ token: ctx.token, entries: form }),
    onSuccess: () => ctx.done("Contenido guardado. La web pública ya muestra los cambios."),
    onError: ctx.fail,
  });
  const fields: Array<{ key: string; label: string; area?: boolean; hint?: string }> = [
    { key: "heroTitle", label: "Titular principal de la portada" },
    { key: "heroText", label: "Texto de presentación", area: true },
    { key: "aboutTitle", label: "Titular «Sobre Oscar»" },
    { key: "aboutText", label: "Texto «Sobre Oscar»", area: true, hint: "Sin titulaciones ni cifras que no puedas acreditar." },
    { key: "resultsText", label: "Texto de resultados (opcional)", area: true, hint: "Solo resultados reales y autorizados." },
    { key: "instagram", label: "Instagram (sin @)" },
    { key: "contactEmail", label: "Email de contacto público" },
    { key: "legalName", label: "Nombre legal completo (aviso legal)" },
    { key: "taxId", label: "NIF (aviso legal)" },
    { key: "address", label: "Dirección (aviso legal)" },
    { key: "iban", label: "IBAN para transferencias (solo lo ven tus clientes con sesión, nunca en público)",
      hint: "Déjalo vacío hasta que quieras mostrarlo en el área privada de tus clientes." },
    { key: "faqText", label: "Preguntas frecuentes (opcional)", area: true,
      hint: "Una pregunta por bloque: primera línea la pregunta, siguientes la respuesta, bloque vacío entre preguntas. Vacío = FAQ por defecto con precios y pago." },
  ];
  return (
    <form className="card p-6" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <h3 className="font-display text-lg font-black uppercase italic">Textos de la web y datos legales</h3>
      <p className="mt-2 text-sm text-[var(--dim)]">
        Los campos legales vacíos se muestran como «pendiente de completar por Oscar».
        Complétalos antes de publicar la web en un dominio propio.
      </p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {fields.map((f) => (
          <div key={f.key} className={f.area ? "sm:col-span-2" : ""}>
            <Field label={f.label} hint={f.hint}>
              {f.area ? (
                <textarea className="input min-h-28" value={form[f.key] ?? ""}
                  onChange={(e) => set(f.key, e.target.value)} />
              ) : (
                <input className="input" value={form[f.key] ?? ""}
                  onChange={(e) => set(f.key, e.target.value)} />
              )}
            </Field>
          </div>
        ))}
      </div>
      <button type="submit" className="btn-primary mt-6" disabled={save.isPending}>
        <span>{save.isPending ? "Guardando…" : "Guardar contenido"}</span>
      </button>
    </form>
  );
}

function TestBadge() {
  return (
    <span className="inline-flex -skew-x-[12deg] bg-[var(--danger)] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
      <span className="skew-x-[12deg]">Test</span>
    </span>
  );
}

function TestModeAdmin({ ctx, onOpenClient }: { ctx: Ctx; onOpenClient: (id: string) => void }) {
  const [password, setPassword] = useState("");
  const [result, setResult] = useState("");
  const [confirmClean, setConfirmClean] = useState(false);
  const createRequest = useMutation({
    mutationFn: () => api.createTestRequest({ token: ctx.token }),
    onSuccess: (d) => {
      setResult(`Solicitud TEST creada: ${d.code} · ${d.email}. Ve a Solicitudes y conviértela en cliente para ensayar el flujo completo.`);
      ctx.done("Solicitud TEST creada (solo registros internos).");
    },
    onError: ctx.fail,
  });
  const createScenario = useMutation({
    mutationFn: () => api.createTestScenario({ token: ctx.token, password }),
    onSuccess: (d) => {
      setResult(`Escenario TEST listo: cliente ${d.email} (contraseña: la que acabas de escribir), solicitud ${d.code}, pago, plan, nutrición, sesión, progreso, check-in y mensaje. Cierra sesión y entra como ese cliente para verificar su área; luego limpia los datos TEST.`);
      ctx.done("Escenario TEST completo creado.");
      onOpenClient(d.clientId);
    },
    onError: ctx.fail,
  });
  const cleanup = useMutation({
    mutationFn: () => api.cleanupTestData({ token: ctx.token }),
    onSuccess: (d) => {
      setConfirmClean(false);
      setResult(`Limpieza hecha: ${d.clientsDeleted} cliente(s) TEST y ${d.requestsDeleted} solicitud(es) TEST eliminados con todo lo asociado.`);
      ctx.done("Datos TEST eliminados por completo.");
    },
    onError: ctx.fail,
  });
  return (
    <div className="space-y-5">
      <div className="card slash p-6">
        <h3 className="flex items-center gap-2 font-display text-lg font-black uppercase italic">
          <FlaskConical className="h-5 w-5 text-[var(--accent)]" aria-hidden /> Modo prueba aislado
        </h3>
        <div className="mt-3 space-y-2 text-[15px] leading-relaxed text-[#d8dade]">
          <p>
            Todo lo de prueba va etiquetado <TestBadge /> y vive solo dentro de la plataforma:
            <strong className="text-white"> no se envía ningún email, WhatsApp ni mensaje de Instagram</strong>,
            ni a Oscar ni a nadie. Las notificaciones son internas del panel y del área del cliente TEST.
          </p>
          <p className="text-sm text-[var(--dim)]">
            Flujo a verificar: solicitud con código OT → conversión a cliente → pago manual
            (transferencia/efectivo) → plan → login del cliente → sesión, progreso, check-in y
            mensaje → limpieza TEST.
          </p>
          <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-[#d8dade]">
            <li>Camino corto: crea el «Escenario TEST completo» (paso 2) con una contraseña de prueba que elijas tú; ya incluye solicitud aceptada, cliente con cuenta, pago, plan, nutrición, sesión, progreso, check-in y mensaje.</li>
            <li>Camino manual: crea la «Solicitud TEST» (paso 1), ve a Solicitudes, ábrela y conviértela en cliente creando su cuenta con contraseña temporal; registra el pago manual y asígnale un plan. Al convertir una solicitud TEST, el cliente queda etiquetado TEST y se borra con la limpieza.</li>
            <li>Verifica el área del cliente: cierra sesión, entra en «Acceso» con el email TEST y la contraseña de prueba, y comprueba plan, sesión, progreso, check-in y mensajes.</li>
            <li>Vuelve a entrar como administrador y pulsa «Limpiar datos TEST» (paso 3): se borran el cliente y su cuenta, la solicitud, pagos, planes, sesiones, progreso, check-ins, mensajes y notificaciones de prueba.</li>
          </ol>
        </div>
        {result ? <div className="mt-4"><OkBox message={result} /></div> : null}
        <div className="mt-5 grid gap-4 lg:grid-cols-3">
          <div className="rounded-[10px] border border-[var(--border)] bg-black/30 p-4">
            <p className="font-display text-base font-black uppercase italic">1 · Solicitud TEST</p>
            <p className="mt-1.5 text-sm text-[var(--dim)]">
              Crea una solicitud de prueba para convertirla a mano desde Solicitudes.
            </p>
            <button type="button" className="btn-ghost mt-4 w-full" disabled={createRequest.isPending}
              onClick={() => createRequest.mutate()}>
              Crear solicitud TEST
            </button>
          </div>
          <form className="rounded-[10px] border border-[rgba(255,212,0,.45)] bg-black/30 p-4"
            onSubmit={(e) => { e.preventDefault(); createScenario.mutate(); }}>
            <p className="font-display text-base font-black uppercase italic">2 · Escenario TEST completo</p>
            <p className="mt-1.5 text-sm text-[var(--dim)]">
              Cliente con cuenta, pago, plan, nutrición, sesión, progreso, check-in y mensaje.
            </p>
            <div className="mt-3">
              <Field label="Contraseña del cliente TEST">
                <input {...FIELDS.createTestScenario.password} className="input" required value={password}
                  placeholder="Mínimo 8 caracteres"
                  onChange={(e) => setPassword(e.target.value)} />
              </Field>
            </div>
            <button type="submit" className="btn-primary mt-4 w-full" disabled={createScenario.isPending}>
              <span>Crear escenario TEST</span>
            </button>
          </form>
          <div className="rounded-[10px] border border-[rgba(255,90,78,.45)] bg-black/30 p-4">
            <p className="font-display text-base font-black uppercase italic">3 · Limpiar datos TEST</p>
            <p className="mt-1.5 text-sm text-[var(--dim)]">
              Borra clientes y cuentas TEST, solicitudes, pagos, planes, sesiones, progreso,
              check-ins, mensajes y notificaciones de prueba.
            </p>
            {confirmClean ? (
              <div className="mt-4 flex gap-2">
                <button type="button" className="btn-primary flex-1" disabled={cleanup.isPending}
                  onClick={() => cleanup.mutate()}>
                  <span>Sí, borrar TEST</span>
                </button>
                <button type="button" className="btn-ghost" onClick={() => setConfirmClean(false)}>
                  Cancelar
                </button>
              </div>
            ) : (
              <button type="button" className="btn-ghost mt-4 w-full" onClick={() => setConfirmClean(true)}>
                <Trash2 className="h-4 w-4 text-[var(--danger)]" aria-hidden /> Limpiar datos TEST
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function AccountAdmin({ ctx }: { ctx: Ctx }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [transferCode, setTransferCode] = useState("");
  const [change, setChange] = useState({ current: "", next: "" });
  const createTransfer = useMutation({
    mutationFn: () => api.createAdminTransfer({ token: ctx.token, currentPassword }),
    onSuccess: (d) => {
      setTransferCode(d.code);
      setCurrentPassword("");
      ctx.done("Código de traspaso generado. Pásaselo a Oscar por un canal privado.");
    },
    onError: ctx.fail,
  });
  const changePassword = useMutation({
    mutationFn: () => api.changePassword({
      token: ctx.token, currentPassword: change.current, newPassword: change.next,
    }),
    onSuccess: () => { setChange({ current: "", next: "" }); ctx.done("Contraseña de administrador cambiada."); },
    onError: ctx.fail,
  });
  return (
    <div className="space-y-5">
      <div className="card slash p-6">
        <h3 className="flex items-center gap-2 font-display text-lg font-black uppercase italic">
          <KeyRound className="h-5 w-5 text-[var(--accent)]" aria-hidden /> Traspaso a Oscar
        </h3>
        <div className="mt-3 space-y-2 text-[15px] leading-relaxed text-[#d8dade]">
          <p>
            Si esta cuenta de administrador es de prueba, no le pases tu contraseña a Oscar.
            Genera un <strong className="text-white">código de traspaso de un solo uso</strong> (válido 7 días):
            Oscar entra en «Acceso → Tengo un código de traspaso», pone su nombre, su email y
            <strong className="text-white"> su propia contraseña</strong>, y la cuenta pasa a ser suya.
            Las sesiones anteriores se invalidan al canjearlo.
          </p>
        </div>
        {transferCode ? (
          <div className="mt-4 rounded-[10px] border border-[rgba(255,212,0,.55)] bg-[rgba(255,212,0,.06)] p-4 text-center">
            <p className="text-[12px] font-black uppercase tracking-[0.2em] text-[var(--dim)]">
              Código de traspaso (se muestra una sola vez)
            </p>
            <p className="font-display mt-1 text-3xl font-black italic tracking-wider text-[var(--accent)]">
              {transferCode}
            </p>
            <p className="mt-1 text-sm text-[var(--dim)]">
              Compártelo solo con Oscar y por un canal privado. Caduca en 7 días o al usarse.
            </p>
          </div>
        ) : null}
        <form className="mt-5 flex flex-wrap items-end gap-3"
          onSubmit={(e) => { e.preventDefault(); createTransfer.mutate(); }}>
          <div className="min-w-60 flex-1">
            <Field label="Tu contraseña actual de administrador">
              <input {...FIELDS.createAdminTransfer.currentPassword} className="input" type="password"
                required autoComplete="current-password" value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)} />
            </Field>
          </div>
          <button type="submit" className="btn-primary" disabled={createTransfer.isPending}>
            <span>Generar código de traspaso</span>
          </button>
        </form>
      </div>
      <form className="card p-6" onSubmit={(e) => { e.preventDefault(); changePassword.mutate(); }}>
        <h3 className="font-display text-lg font-black uppercase italic">Cambiar mi contraseña</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Contraseña actual">
            <input {...FIELDS.changePassword.currentPassword} className="input" type="password" required
              autoComplete="current-password" value={change.current}
              onChange={(e) => setChange({ ...change, current: e.target.value })} />
          </Field>
          <Field label="Nueva contraseña (mín. 8)">
            <input {...FIELDS.changePassword.newPassword} className="input" type="password" required
              autoComplete="new-password" value={change.next}
              onChange={(e) => setChange({ ...change, next: e.target.value })} />
          </Field>
        </div>
        <button type="submit" className="btn-ghost mt-5" disabled={changePassword.isPending}>
          Cambiar contraseña
        </button>
      </form>
    </div>
  );
}

function ProductionInfo() {
  return (
    <div className="space-y-5">
      <div className="card slash p-6">
        <h3 className="flex items-center gap-2 font-display text-lg font-black uppercase italic">
          <Database className="h-5 w-5 text-[var(--accent)]" aria-hidden /> Estado actual
        </h3>
        <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-[#d8dade]">
          <p>
            Esta versión funciona de forma completa dentro de Muse: web pública, formulario,
            cuentas con contraseña cifrada (hash PBKDF2), roles validados en el servidor y
            datos guardados en la base de datos de la aplicación. Cada cliente solo puede ver
            sus propios datos; el administrador lo ve todo.
          </p>
          <p>
            <strong className="text-white">GitHub guarda el código y el paquete de producción, no la app en ejecución:</strong>{" "}
            es una aplicación fullstack con base de datos y cuentas, así que no puede funcionar como
            página estática de GitHub Pages. Para publicarla en un dominio propio hace falta
            desplegar el servidor y conectar Supabase (abajo).
          </p>
          <p>
            <strong className="text-white">Supabase todavía no está conectado.</strong> El modelo
            de datos ya replica las tablas previstas (profiles, services, consultation_requests,
            clients, training_plans, exercises, workout_sessions, nutrition_plans,
            progress_records, check_ins, testimonials, notifications) con UUID y marcas de
            tiempo, para que la migración sea directa.
          </p>
        </div>
      </div>
      <div className="card p-6">
        <h3 className="flex items-center gap-2 font-display text-lg font-black uppercase italic">
          <Rocket className="h-5 w-5 text-[var(--accent)]" aria-hidden /> Pasos para producción con Supabase
        </h3>
        <ol className="mt-4 list-decimal space-y-2.5 pl-5 text-[15px] leading-relaxed text-[#d8dade]">
          <li>Crear el proyecto en Supabase y guardar las claves en variables de entorno (nunca en el código ni en el navegador: la clave <em>service role</em> solo en servidor).</li>
          <li>Ejecutar las migraciones SQL del paquete de producción: tablas con UUID, claves foráneas, índices y <em>Row Level Security</em> activada en todas las tablas.</li>
          <li>Políticas RLS: el cliente solo accede a filas con su propio <em>auth.uid()</em>; el administrador, mediante un rol guardado en <em>profiles</em> y comprobado en servidor, nunca desde el frontend.</li>
          <li>Activar Supabase Auth (email + contraseña), invitar a los clientes desde el panel y configurar la recuperación de contraseña por email.</li>
          <li>Crear el bucket privado de Storage para fotos de progreso, con políticas por usuario.</li>
          <li>Desplegar el frontend en un dominio propio con HTTPS, completar los datos legales en «Contenido y legal» y revisar SEO (metadatos y datos estructurados ya incluidos).</li>
          <li>Antes de abrir al público: copia de seguridad, prueba de acceso cruzado entre dos clientes y revisión de la política de privacidad.</li>
        </ol>
        <p className="mt-4 text-sm text-[var(--dim)]">
          El cobro es manual por transferencia bancaria o efectivo, con registro de pagos y
          renovaciones en este panel; no hay pasarela online. Mensajería interna, fotos de
          progreso privadas y plantillas de plan ya funcionan en esta versión.
        </p>
      </div>
    </div>
  );
}
