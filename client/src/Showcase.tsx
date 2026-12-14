import { useDeferredValue, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight, Bell, CalendarCheck, Check, ChevronLeft, ChevronRight,
  ClipboardList, Dumbbell, LayoutDashboard, Lock, Plus, Salad, Send,
  Sparkles, Trash2, UserRound, Wallet, X,
} from "lucide-react";
import { api } from "./api";
import { Empty, ErrorBox, Field, errText, fmtNum, type PublicSite } from "./ui";
import type { Go } from "./Public";

/* ================================================================== */
/* Demo interactiva de la plataforma. Datos de ejemplo etiquetados    */
/* DEMO: todo ocurre en tu navegador, no se guarda nada ni se envía   */
/* ningún mensaje. Sirve para tocar el flujo real antes de registrarte*/
/* ================================================================== */

function DemoBadge() {
  return (
    <span className="inline-flex -skew-x-[12deg] items-center bg-[var(--accent)] px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-black">
      <span className="skew-x-[12deg]">Demo interactiva · datos de ejemplo</span>
    </span>
  );
}

function RequestDemo({ go }: { go: Go }) {
  const [goal, setGoal] = useState("Ganar masa muscular");
  const [plan, setPlan] = useState("3 meses · 180 €");
  const [sent, setSent] = useState(false);
  return (
    <div>
      <p className="text-sm leading-relaxed text-[var(--dim)]">
        Así es la solicitud real: eliges objetivo y plan, envías y recibes tu código OT.
        Pruébalo aquí (demo) o hazla de verdad en dos minutos.
      </p>
      <div className="mt-4 space-y-4">
        <fieldset>
          <legend className="mb-2 text-[13px] font-bold uppercase tracking-wide text-[var(--dim)]">Tu objetivo</legend>
          <div className="flex flex-wrap gap-2">
            {["Ganar masa muscular", "Perder grasa", "Recomposición", "Ganar fuerza"].map((g) => (
              <button key={g} type="button" aria-pressed={goal === g} onClick={() => { setGoal(g); setSent(false); }}
                className={`chip ${goal === g ? "chip-on" : ""} px-3.5 py-2 text-sm`}>{g}</button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-[13px] font-bold uppercase tracking-wide text-[var(--dim)]">Plan 1:1</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {["1 mes · 70 €", "3 meses · 180 €", "6 meses · 350 €", "1 año · 500 €"].map((p) => (
              <button key={p} type="button" aria-pressed={plan === p} onClick={() => { setPlan(p); setSent(false); }}
                className={`rounded-[10px] border px-3 py-3 text-sm font-extrabold ${plan === p ? "border-[var(--accent)] bg-[rgba(255,212,0,.08)] text-[var(--accent)]" : "border-[var(--border)] text-[#d8dade]"}`}>
                {p}
              </button>
            ))}
          </div>
        </fieldset>
        {sent ? (
          <p role="status" className="rounded-[10px] border border-[rgba(61,220,132,.4)] bg-[rgba(61,220,132,.08)] px-4 py-3 text-sm font-semibold">
            <Check className="mr-1.5 inline h-4 w-4 text-[var(--ok)]" aria-hidden />
            Demo: solicitud registrada con código <strong className="text-[var(--accent)]">OT-DEMO-0001</strong> ·
            {goal} · {plan}. En la real, Oscar la ve al instante en su panel.
          </p>
        ) : (
          <button type="button" className="btn-primary w-full" onClick={() => setSent(true)}>
            <span>Enviar solicitud (demo)</span><Send className="h-4 w-4" aria-hidden />
          </button>
        )}
        <button type="button" className="btn-ghost w-full" onClick={() => go("solicitar")}>
          Hacer la solicitud real <ArrowRight className="h-4 w-4 text-[var(--accent)]" aria-hidden />
        </button>
      </div>
    </div>
  );
}

function ClientDemo({ go }: { go: Go }) {
  const [doneSets, setDoneSets] = useState<boolean[]>([true, true, false, false]);
  const [weight, setWeight] = useState("80");
  const [reps, setReps] = useState("8");
  const [adherence, setAdherence] = useState(4);
  const w = Number(weight.replace(",", ".")) || 0;
  const r = Math.max(1, Number(reps) || 1);
  const est1rm = w * (1 + r / 30);
  const doneCount = doneSets.filter(Boolean).length;
  return (
    <div>
      <p className="text-sm leading-relaxed text-[var(--dim)]">
        Tu área privada de verdad: plan por días, registro de series con 1RM estimado,
        nutrición con adherencia y revisiones. Toca las series para completarlas.
      </p>
      <div className="mt-4 rounded-[10px] border border-[var(--border)] bg-black/40 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-display text-base font-black uppercase italic">Día 1 · Empuje</p>
          <span className="text-xs font-black uppercase tracking-wide text-[var(--accent)]">
            {doneCount}/{doneSets.length} series
          </span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#26272c]" role="progressbar"
          aria-valuenow={doneCount} aria-valuemin={0} aria-valuemax={doneSets.length}
          aria-label="Series completadas en la demo">
          <div className="h-full -skew-x-[24deg] bg-[var(--accent)] transition-all"
            style={{ width: `${(doneCount / doneSets.length) * 100}%` }} />
        </div>
        <p className="mt-3 text-sm font-bold">Press de banca con barra · 4 × 6-8 · RIR 2 · descanso 90s</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {doneSets.map((done, i) => (
            <button key={i} type="button" aria-pressed={done}
              aria-label={`Serie ${i + 1} de press de banca ${done ? "completada" : "pendiente"}`}
              onClick={() => setDoneSets(doneSets.map((d, j) => (j === i ? !d : d)))}
              className={`flex h-11 w-11 items-center justify-center rounded-[10px] border font-black ${done ? "border-[var(--accent)] bg-[var(--accent)] text-black" : "border-[#3a3b41] text-[var(--dim)]"}`}>
              {done ? <Check className="h-5 w-5" aria-hidden /> : i + 1}
            </button>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-3 items-end gap-3">
          <Field label="Peso (kg)">
            <input className="input" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />
          </Field>
          <Field label="Reps">
            <input className="input" inputMode="numeric" value={reps} onChange={(e) => setReps(e.target.value)} />
          </Field>
          <p className="pb-1 text-sm">
            <span className="block text-[11px] font-black uppercase tracking-wide text-[var(--dim)]">1RM estimado</span>
            <strong className="font-display text-xl font-black italic text-[var(--accent)]">
              {est1rm.toLocaleString("es-ES", { maximumFractionDigits: 1 })} kg
            </strong>
          </p>
        </div>
      </div>
      <div className="mt-4 rounded-[10px] border border-[var(--border)] bg-black/40 p-4">
        <Field label={`Adherencia nutrición hoy: ${adherence}/5`}>
          <input type="range" min={1} max={5} step={1} value={adherence}
            aria-label="Adherencia a la nutrición en la demo"
            className="w-full accent-[#ffd400]" onChange={(e) => setAdherence(Number(e.target.value))} />
        </Field>
        <p className="mt-1 text-[13px] text-[var(--dim)]">
          {adherence >= 4 ? "Semana sólida: Oscar lo ve en tu revisión y ajusta solo si hace falta."
            : "Semana floja: queda registrada y Oscar adapta pautas y cargas en la revisión."}
        </p>
      </div>
      <button type="button" className="btn-ghost mt-4 w-full" onClick={() => go("acceso")}>
        <Lock className="h-4 w-4 text-[var(--accent)]" aria-hidden /> Acceso clientes
      </button>
    </div>
  );
}

function AdminDemo() {
  const [stage, setStage] = useState(0);
  const [planItems, setPlanItems] = useState<string[]>(["Press de banca con barra", "Jalón al pecho en polea"]);
  const stages = ["Solicitud nueva OT-DEMO", "Convertida en cliente", "Pago manual registrado", "Plan asignado"];
  const pool = ["Sentadilla con barra", "Remo Gironda en polea", "Peso muerto rumano con barra", "Elevaciones laterales con mancuernas"];
  const nextToAdd = pool.find((p) => !planItems.includes(p));
  return (
    <div>
      <p className="text-sm leading-relaxed text-[var(--dim)]">
        El panel de Oscar: solicitudes que se convierten en clientes, pagos manuales,
        renovaciones y constructor de planes desde la biblioteca. Avanza el flujo:
      </p>
      <ol className="mt-4 space-y-2">
        {stages.map((label, i) => (
          <li key={label} className={`flex items-center gap-3 rounded-[10px] border px-4 py-3 text-sm font-bold ${i < stage ? "border-[rgba(61,220,132,.45)]" : i === stage ? "border-[var(--accent)] bg-[rgba(255,212,0,.06)]" : "border-[var(--border)] text-[var(--dim)]"}`}>
            <span className={`flex h-7 w-7 shrink-0 -skew-x-[12deg] items-center justify-center text-[13px] font-black ${i < stage ? "bg-[var(--ok)] text-black" : i === stage ? "bg-[var(--accent)] text-black" : "border border-[#3a3b41]"}`}>
              <span className="skew-x-[12deg]">{i < stage ? "✓" : i + 1}</span>
            </span>
            {label}
            {i === 2 && stage > 2 ? <span className="ml-auto text-[var(--accent)]">180 € · transferencia</span> : null}
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn-primary !min-h-11 flex-1" disabled={stage >= stages.length}
          onClick={() => setStage((s) => Math.min(stages.length, s + 1))}>
          <span>{stage >= stages.length ? "Flujo completado (demo)" : `Avanzar: ${stages[stage]}`}</span>
        </button>
        <button type="button" className="btn-ghost !min-h-11" onClick={() => setStage(0)}>Reiniciar demo</button>
      </div>
      <div className="mt-4 rounded-[10px] border border-[var(--border)] bg-black/40 p-4">
        <p className="flex items-center gap-2 text-[13px] font-black uppercase tracking-[0.16em] text-[var(--accent)]">
          <Dumbbell className="h-4 w-4" aria-hidden /> Constructor de plan (demo)
        </p>
        <ul className="mt-3 space-y-2">
          {planItems.map((item) => (
            <li key={item} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm font-semibold">
              {item}
              <button type="button" aria-label={`Quitar ${item} del plan demo`}
                className="rounded-md border border-[var(--border)] p-1.5 text-[var(--dim)] hover:text-[var(--danger)]"
                onClick={() => setPlanItems(planItems.filter((p) => p !== item))}>
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        {nextToAdd ? (
          <button type="button" className="btn-ghost mt-3 w-full !min-h-11"
            onClick={() => setPlanItems([...planItems, nextToAdd])}>
            <Plus className="h-4 w-4 text-[var(--accent)]" aria-hidden /> Añadir {nextToAdd}
          </button>
        ) : (
          <p className="mt-3 text-[13px] text-[var(--dim)]">En el panel real buscas entre los ejercicios base y sus variantes, reordenas, duplicas días y guardas plantillas.</p>
        )}
      </div>
    </div>
  );
}

export function InteractiveDemo({ go }: { go: Go }) {
  const [tab, setTab] = useState<"solicitud" | "cliente" | "admin">("solicitud");
  const tabs = [
    { id: "solicitud" as const, label: "1 · Solicitud", icon: ClipboardList },
    { id: "cliente" as const, label: "2 · Área cliente", icon: UserRound },
    { id: "admin" as const, label: "3 · Panel Oscar", icon: LayoutDashboard },
  ];
  return (
    <div className="card slash p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DemoBadge />
        <p className="flex items-center gap-4 text-[12px] font-bold uppercase tracking-wide text-[var(--metal)]">
          <span className="inline-flex items-center gap-1.5"><Bell className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden /> Avisos internos</span>
          <span className="inline-flex items-center gap-1.5"><Wallet className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden /> Pago manual</span>
          <span className="hidden items-center gap-1.5 sm:inline-flex"><CalendarCheck className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden /> Revisiones</span>
          <span className="hidden items-center gap-1.5 sm:inline-flex"><Salad className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden /> Nutrición</span>
        </p>
      </div>
      <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Demo de la plataforma">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`chip ${tab === t.id ? "chip-on" : ""} px-4 py-2.5 text-sm`}>
            <t.icon className="h-4 w-4" aria-hidden /> {t.label}
          </button>
        ))}
      </div>
      <div className="mt-5">
        {tab === "solicitud" ? <RequestDemo go={go} /> : null}
        {tab === "cliente" ? <ClientDemo go={go} /> : null}
        {tab === "admin" ? <AdminDemo /> : null}
      </div>
      <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-[var(--dim)]">
        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden />
        Demo con datos de ejemplo en tu navegador: no se guarda nada, no hay clientes inventados
        ni resultados falsos. El flujo real funciona igual, con tu cuenta privada.
      </p>
    </div>
  );
}

/* ================================================================== */
/* Biblioteca de ejercicios BASE curados con ficha rica.              */
/* ================================================================== */

const BASE_PAGE_SIZE = 12;

export function BaseLibrary({ group }: { group: string }) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("");
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const deferredQuery = useDeferredValue(query);
  const results = useQuery({
    queryKey: ["base-exercises", deferredQuery, group, level, featuredOnly, page],
    queryFn: () => api.searchBaseExercises({
      query: deferredQuery, muscleGroup: group, level, featuredOnly,
      limit: BASE_PAGE_SIZE, offset: page * BASE_PAGE_SIZE,
    }),
    placeholderData: (previous) => previous,
  });
  const detail = useQuery({
    queryKey: ["base-exercise", selectedId],
    queryFn: () => api.getBaseExercise({ id: selectedId ?? "" }),
    enabled: Boolean(selectedId),
  });
  const total = results.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / BASE_PAGE_SIZE));
  const resetPage = () => setPage(0);

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_180px_auto]">
        <Field label="Buscar ejercicio base">
          <input className="input" value={query} maxLength={120}
            placeholder="Press de banca, dominadas, sentadilla…"
            onChange={(e) => { setQuery(e.target.value); resetPage(); }} />
        </Field>
        <Field label="Nivel">
          <select className="input" value={level}
            onChange={(e) => { setLevel(e.target.value); resetPage(); }}>
            <option value="">Todos los niveles</option>
            {["Principiante", "Intermedio", "Avanzado"].map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </Field>
        <div className="flex items-end">
          <button type="button" aria-pressed={featuredOnly}
            className={`chip w-full justify-center px-4 py-3 text-sm ${featuredOnly ? "chip-on" : ""}`}
            onClick={() => { setFeaturedOnly((v) => !v); resetPage(); }}>
            <Sparkles className="h-4 w-4" aria-hidden /> Solo destacados
          </button>
        </div>
      </div>

      <p className="mt-4 text-sm font-bold" role="status">
        {results.isPending ? "Cargando ejercicios base…"
          : `${fmtNum(total)} fichas base${group ? ` de ${group}` : ""} · toca una para ver su ficha`}
        {results.isFetching && !results.isPending
          ? <span className="ml-2 font-semibold text-[var(--dim)]">Actualizando…</span> : null}
      </p>

      {results.error ? (
        <div className="mt-4"><ErrorBox message={errText(results.error)} /></div>
      ) : results.data?.bases.length ? (
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {results.data.bases.map((b) => (
            <li key={b.id}>
              <button type="button" onClick={() => setSelectedId(b.id)}
                aria-label={`Ver ficha completa de ${b.name}`}
                className={`block w-full rounded-[10px] border bg-black/30 p-4 text-left transition hover:border-[var(--accent)] ${selectedId === b.id ? "border-[var(--accent)]" : "border-[var(--border)]"}`}>
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-base font-black uppercase italic leading-tight">{b.name}</span>
                  {b.featured ? (
                    <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-black">Destacado</span>
                  ) : null}
                </span>
                <span className="mt-1.5 block text-[13px] font-semibold text-[var(--dim)]">
                  {b.muscleGroup} · {b.level} · {b.equipmentOptions.join(", ")}
                </span>
                <span className="mt-2 block text-[13px] leading-relaxed text-[#d8dade]">
                  <strong className="text-[var(--accent)]">Principal:</strong> {b.primaryMuscles}
                </span>
                <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] font-bold">
                  <span><span className="text-[var(--accent)]">{b.defaultSets}</span> series</span>
                  <span><span className="text-[var(--accent)]">{b.defaultReps}</span> reps</span>
                  <span><span className="text-[var(--accent)]">{b.restSeconds}s</span> descanso</span>
                  <span className="text-[var(--dim)]">Ver ficha →</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : !results.isPending ? (
        <div className="mt-4">
          <Empty title="Sin ejercicios base con esos filtros"
            body="Prueba con menos palabras o quita el filtro de destacados." />
        </div>
      ) : null}

      {pageCount > 1 ? (
        <nav className="mt-6 flex items-center justify-between gap-3" aria-label="Paginación de ejercicios base">
          <button type="button" className="btn-ghost min-w-0 flex-1 !min-h-11 !px-3" disabled={page === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}>
            <ChevronLeft className="h-4 w-4" aria-hidden /> Anterior
          </button>
          <span className="whitespace-nowrap text-sm font-bold text-[var(--dim)]">{page + 1} / {fmtNum(pageCount)}</span>
          <button type="button" className="btn-ghost min-w-0 flex-1 !min-h-11 !px-3" disabled={page >= pageCount - 1}
            onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}>
            Siguiente <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </nav>
      ) : null}

      {selectedId ? (
        <div className="mt-6 rounded-[var(--radius)] border border-[rgba(255,212,0,.5)] bg-[rgba(255,212,0,.03)] p-5 sm:p-6">
          {detail.isPending ? (
            <p className="text-sm font-semibold text-[var(--dim)]" role="status">Cargando ficha…</p>
          ) : detail.error || !detail.data ? (
            <ErrorBox message={errText(detail.error)} />
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[12px] font-black uppercase tracking-[0.2em] text-[var(--accent)]">
                    Ficha de ejercicio base · {detail.data.base.muscleGroup}
                  </p>
                  <h3 className="font-display mt-1 text-2xl font-black uppercase italic leading-tight">
                    {detail.data.base.name}
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-[var(--dim)]">
                    {detail.data.base.level} · {detail.data.base.equipmentOptions.join(", ")} ·
                    {" "}{detail.data.base.defaultSets} series × {detail.data.base.defaultReps} reps ·
                    descanso {detail.data.base.restSeconds}s
                  </p>
                </div>
                <button type="button" aria-label="Cerrar ficha"
                  className="rounded-lg border border-[var(--border)] p-2.5"
                  onClick={() => setSelectedId(null)}>
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </div>
              <div className="mt-5 grid gap-5 lg:grid-cols-2">
                <div className="space-y-4 text-sm leading-relaxed">
                  <p><strong className="text-[var(--accent)]">Músculos principales:</strong> {detail.data.base.primaryMuscles}</p>
                  <p><strong className="text-[var(--accent)]">Secundarios:</strong> {detail.data.base.secondaryMuscles}</p>
                  <p><strong className="text-[var(--accent)]">Articulaciones:</strong> {detail.data.base.joints}</p>
                  <p><strong className="text-[var(--accent)]">Clave técnica:</strong> {detail.data.base.cue}</p>
                  <div>
                    <p className="font-black uppercase tracking-wide text-[var(--accent)]">Alternativas del grupo</p>
                    <p className="mt-1 text-[#d8dade]">{detail.data.base.alternatives.join(" · ")}</p>
                  </div>
                </div>
                <div className="space-y-4 text-sm leading-relaxed">
                  <div>
                    <p className="font-black uppercase tracking-wide text-[var(--accent)]">Técnica paso a paso</p>
                    <ol className="mt-2 list-decimal space-y-2 pl-5 text-[#d8dade]">
                      {detail.data.base.technique.map((step) => <li key={step}>{step}</li>)}
                    </ol>
                  </div>
                  <div>
                    <p className="font-black uppercase tracking-wide text-[var(--danger)]">Errores comunes</p>
                    <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[#d8dade]">
                      {detail.data.base.mistakes.map((m) => <li key={m}>{m}</li>)}
                    </ul>
                  </div>
                </div>
              </div>
              <div className="mt-6 border-t border-[var(--border)] pt-4">
                <p className="text-sm font-bold">
                  Variantes de este ejercicio en la biblioteca:{" "}
                  <span className="text-[var(--accent)]">{fmtNum(detail.data.variantTotal)}</span>
                  <span className="font-semibold text-[var(--dim)]">
                    {" "}(equipamiento × agarre/posición × unilateral × ejecución; etiquetadas como variantes, no como ejercicios distintos)
                  </span>
                </p>
                {detail.data.variants.length ? (
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {detail.data.variants.slice(0, 12).map((v) => (
                      <li key={v.id} className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[#d8dade]">
                        {v.name}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

export type { PublicSite };
