import { useDeferredValue, useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
ArrowRight, ArrowLeft, Check, ChevronLeft, ChevronRight,
ClipboardList, Dumbbell, Instagram, LibraryBig, LineChart,
Lock, Mail, MessageSquareQuote, RefreshCw, Salad, Send, ShieldCheck,
Sparkles, Target, UserRound, Wallet, X, Zap, Calculator, Flame, Gauge,
} from "lucide-react";
import { api } from "./api";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import logo from "./assets/logo.png";
import { BaseLibrary, InteractiveDemo } from "./Showcase";
import heroImg from "./assets/hero.jpg";
import mealImg from "./assets/meal.jpg";
import rowImg from "./assets/row.jpg";
import {
Empty, ErrorBox, Field, Paragraphs, SectionHead, errText, fmtEur, fmtNum,
type PublicSite, type Service,
} from "./ui";

const FIELDS = actionFields<typeof Actions>();

export type Go = (view: string) => void;

const IG_URL = "https://www.instagram.com/oscar89_fit/";

function ServiceCard({ service, go, featured }: { service: Service; go: Go; featured?: boolean }) {
  const includes = service.includes.split("\n").map((s) => s.trim()).filter(Boolean);
  const months = service.durationMonths || 1;
  const perMonth = service.priceEur ? service.priceEur / months : 0;
  const saving = service.priceEur && months > 1 ? 70 * months - service.priceEur : 0;
  return (
    <article className={`card slash flex flex-col p-6 ${featured ? "!border-[var(--accent)] shadow-[0_0_0_1px_var(--accent),0_24px_50px_rgba(0,0,0,.5)]" : ""}`}>
      {featured ? (
        <p className="mb-3 inline-flex w-fit -skew-x-[12deg] bg-[var(--accent)] px-3 py-1 text-[11px] font-black uppercase tracking-wider text-black">
          <span className="skew-x-[12deg]">Plan equilibrado</span>
        </p>
      ) : null}
      {service.tagline ? (
        <p className="text-[12px] font-black uppercase tracking-[0.2em] text-[var(--accent)]">
          {service.tagline}
        </p>
      ) : null}
      <h3 className="font-display mt-2 text-2xl font-black uppercase italic leading-tight">
        {service.name}
      </h3>
      {service.description ? (
        <p className="mt-3 text-[15px] leading-relaxed text-[var(--dim)]">{service.description}</p>
      ) : null}
      {includes.length ? (
        <ul className="mt-4 space-y-2">
          {includes.map((item) => (
            <li key={item} className="flex items-start gap-2 text-sm">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-auto pt-6">
        {service.priceEur ? (
          <div className="mb-4">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-display text-4xl font-black italic text-[var(--accent)]">{fmtEur(service.priceEur)}</span>
              <span className="text-sm font-bold text-[var(--dim)]">
                / {months === 12 ? "1 año" : months === 1 ? "1 mes" : `${months} meses`}
              </span>
            </p>
            <p className="mt-1 text-[13px] font-semibold text-[var(--dim)]">
              Equivale a {perMonth.toLocaleString("es-ES", { maximumFractionDigits: 2 })} €/mes
              {saving > 0 ? (
                <> · <span className="font-black text-[var(--ok)]">ahorras {fmtEur(saving)}</span> frente a pagar mes a mes ({fmtEur(70 * months)})</>
              ) : null}
            </p>
          </div>
        ) : (
          <p className="mb-3 text-sm font-bold text-[var(--metal)]">
            {service.priceLabel || "Precio: a consultar con Oscar"}
          </p>
        )}
        <button type="button" className="btn-primary w-full" onClick={() => go(`solicitar:${service.id}`)}>
          <span>Elegir este plan</span>
          <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </article>
  );
}

const DEFAULT_FAQ: Array<[string, string]> = [
  ["¿Cuánto cuesta la asesoría 1:1?",
   "70 € por 1 mes, 180 € por 3 meses, 350 € por 6 meses o 500 € por 1 año. Cuanto más largo el plan, menos pagas por mes: el anual equivale a 41,67 €/mes y ahorras 340 € frente a pagar mes a mes."],
  ["¿Cómo se paga?",
   "Por transferencia bancaria o en efectivo, directamente con Oscar tras enviar tu solicitud. En esta web no hay pasarela de pago online: primero Oscar valora tu caso, acordáis el plan y te pasa las instrucciones de pago."],
  ["¿Hay permanencia?",
   "Ninguna más allá del plan que elijas. Si contratas 1 mes, al terminar decides si renuevas; no hay renovaciones automáticas ni cargos sorpresa."],
  ["¿Cómo empiezo?",
   "Envía el formulario de solicitud (4 pasos). Oscar lo revisa personalmente, te contacta para la valoración inicial y, una vez acordado el plan y el pago, te crea tu acceso al área privada con tu entrenamiento y tu nutrición."],
  ["¿Qué necesito para entrenar?",
   "Lo que tengas: gimnasio completo, gimnasio básico o material en casa. En la solicitud indicas tu equipamiento y disponibilidad, y el plan se construye con eso."],
  ["¿Cada cuánto se revisa mi plan?",
   "Con revisiones periódicas desde tu área privada: registras sesiones, progreso y sensaciones, y Oscar valora y ajusta entrenamiento y nutrición según tu evolución."],
  ["¿Qué incluye exactamente?",
   "Plan de entrenamiento personalizado, plan de nutrición, seguimiento con revisiones, ajustes según progreso y acceso a la plataforma con tu área privada y la biblioteca de ejercicios."],
  ["¿Qué pasa con mis datos?",
   "Solo se usan para responder a tu solicitud y, si te conviertes en cliente, para prestarte el servicio. Puedes consultar la política de privacidad en el pie de la web."],
];
function parseFaq(text: string): Array<[string, string]> {
  const rows = text.split(/\n{2,}/).map((block) => {
    const [q, ...rest] = block.split("\n");
    return [(q ?? "").trim(), rest.join(" ").trim()] as [string, string];
  }).filter(([q, a]) => q && a);
  return rows.length ? rows : DEFAULT_FAQ;
}

const LIBRARY_PAGE_SIZE = 24;
const LEVELS = ["Principiante", "Intermedio", "Avanzado"];

function LibraryBrowser({ library }: { library: PublicSite["exerciseLibrary"] }) {
  const [mode, setMode] = useState<"base" | "variantes">("base");
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  const [equipment, setEquipment] = useState("");
  const [level, setLevel] = useState("");
  const [page, setPage] = useState(0);
  const deferredQuery = useDeferredValue(query);
  const results = useQuery({
    queryKey: ["public-exercises", deferredQuery, group, equipment, level, page],
    queryFn: () => api.searchPublicExercises({
      query: deferredQuery, muscleGroup: group, equipment, level,
      limit: LIBRARY_PAGE_SIZE, offset: page * LIBRARY_PAGE_SIZE,
    }),
    placeholderData: (previous) => previous,
  });
  const total = results.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / LIBRARY_PAGE_SIZE));
  const hasFilters = Boolean(query || group || equipment || level);
  const resetPage = () => setPage(0);
  const clearFilters = () => {
    setQuery(""); setGroup(""); setEquipment(""); setLevel(""); setPage(0);
  };

  return (
    <div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-label="Grupos musculares">
        {library.groups.map((g) => {
          const selected = group === g.name;
          return (
            <li key={g.name}>
              <button
                type="button"
                aria-pressed={selected}
                aria-label={`Ver ejercicios de ${g.name}`}
                onClick={() => { setGroup(selected ? "" : g.name); resetPage(); }}
                className={`card slash block w-full p-4 text-left transition hover:border-[var(--accent)] ${
                  selected ? "!border-[var(--accent)] bg-[rgba(255,212,0,.07)]" : ""
                }`}
              >
                <span className="font-display block text-2xl font-black italic text-[var(--accent)]">
                  {fmtNum(g.baseCount)} base
                </span>
                <span className="mt-1 block text-[13px] font-extrabold uppercase tracking-wide">
                  {g.name}
                </span>
                <span className="mt-1 block text-xs font-semibold text-[var(--dim)]">
                  {fmtNum(g.count)} variantes · {selected ? "toca para quitar el filtro" : "toca para explorar"}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-6 flex flex-wrap items-center gap-2" role="tablist" aria-label="Tipo de ejercicio">
        <button type="button" role="tab" aria-selected={mode === "base"}
          onClick={() => setMode("base")}
          className={`chip ${mode === "base" ? "chip-on" : ""} px-4 py-2.5 text-sm`}>
          Ejercicios base curados ({fmtNum(library.baseTotal)})
        </button>
        <button type="button" role="tab" aria-selected={mode === "variantes"}
          onClick={() => setMode("variantes")}
          className={`chip ${mode === "variantes" ? "chip-on" : ""} px-4 py-2.5 text-sm`}>
          Variantes ({fmtNum(library.total)})
        </button>
        <p className="w-full text-[13px] leading-relaxed text-[var(--dim)] sm:w-auto sm:flex-1">
          Conteos honestos: <strong className="text-white">{fmtNum(library.baseTotal)} fichas base</strong>
          {" "}({fmtNum(library.distinctBaseNames)} nombres distintos entre grupos, {fmtNum(library.featuredTotal)} destacados)
          y <strong className="text-white">{fmtNum(library.total)} variantes</strong> de equipamiento, agarre y ejecución.
          Las variantes no se venden como ejercicios distintos.
        </p>
      </div>

      {mode === "base" ? (
        <div className="card mt-4 p-5 sm:p-6">
          <BaseLibrary group={group} />
        </div>
      ) : (
      <div className="card mt-4 p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_220px_180px_auto]">
          <Field label="Buscar ejercicio">
            <input
              {...FIELDS.searchPublicExercises.query}
              className="input"
              value={query}
              placeholder="Press banca, jalón neutro, sentadilla búlgara…"
              onChange={(e) => { setQuery(e.target.value); resetPage(); }}
            />
          </Field>
          <Field label="Equipamiento">
            <select
              className="input"
              value={equipment}
              onChange={(e) => { setEquipment(e.target.value); resetPage(); }}
            >
              <option value="">Todo el equipamiento</option>
              {library.equipments.map((eq) => (
                <option key={eq} value={eq}>{eq}</option>
              ))}
            </select>
          </Field>
          <Field label="Nivel">
            <select
              className="input"
              value={level}
              onChange={(e) => { setLevel(e.target.value); resetPage(); }}
            >
              <option value="">Todos los niveles</option>
              {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </Field>
          <div className="flex items-end">
            <button type="button" className="btn-ghost w-full !min-h-12" onClick={clearFilters} disabled={!hasFilters}>
              <X className="h-4 w-4" aria-hidden /> Limpiar filtros
            </button>
          </div>
        </div>
        {group ? (
          <p className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-bold text-[var(--dim)]">Grupo:</span>
            <button type="button" className="chip chip-on" onClick={() => { setGroup(""); resetPage(); }}
              aria-label={`Quitar filtro de grupo ${group}`}>
              {group} <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-bold" role="status">
            {results.isPending
              ? "Cargando ejercicios…"
              : `${fmtNum(total)} ${total === 1 ? "ejercicio" : "ejercicios"}${hasFilters ? " con estos filtros" : " en la biblioteca"}`}
            {results.isFetching && !results.isPending ? (
              <span className="ml-2 font-semibold text-[var(--dim)]">Actualizando…</span>
            ) : null}
          </p>
          {total > 0 ? (
            <p className="text-sm font-semibold text-[var(--dim)]">
              Mostrando {fmtNum(page * LIBRARY_PAGE_SIZE + 1)}–
              {fmtNum(Math.min(total, (page + 1) * LIBRARY_PAGE_SIZE))} · Página {page + 1} de {fmtNum(pageCount)}
            </p>
          ) : null}
        </div>

        {results.error ? (
          <div className="mt-4">
            <ErrorBox message={`No se ha podido cargar la biblioteca. ${errText(results.error)}`} />
            <button type="button" className="btn-ghost mt-3" onClick={() => void results.refetch()}>
              <RefreshCw className="h-4 w-4 text-[var(--accent)]" aria-hidden /> Reintentar
            </button>
          </div>
        ) : results.data?.exercises.length ? (
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {results.data.exercises.map((ex) => (
              <li key={ex.id} className="rounded-[10px] border border-[var(--border)] bg-black/30 p-4">
                <p className="font-display text-base font-black uppercase italic leading-tight">{ex.name}</p>
                <p className="mt-1.5 text-[13px] font-semibold text-[var(--dim)]">
                  {ex.muscleGroup} · {ex.equipment} · {ex.level}
                </p>
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] font-bold">
                  <span><span className="text-[var(--accent)]">{ex.defaultSets}</span> series</span>
                  <span><span className="text-[var(--accent)]">{ex.defaultReps}</span> reps</span>
                  <span><span className="text-[var(--accent)]">{ex.restSeconds}s</span> descanso</span>
                </p>
                {ex.instructions ? (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-[13px] font-bold text-[var(--accent)]">
                      Indicación técnica
                    </summary>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{ex.instructions}</p>
                  </details>
                ) : null}
              </li>
            ))}
          </ul>
        ) : !results.isPending ? (
          <div className="mt-4">
            <Empty
              title="Sin resultados"
              body="Ningún ejercicio coincide con esa búsqueda. Prueba con menos palabras o limpia los filtros."
            />
          </div>
        ) : null}

        {pageCount > 1 ? (
          <nav className="mt-6 flex items-center justify-between gap-3" aria-label="Paginación de ejercicios">
            <button
              type="button" className="btn-ghost min-w-0 flex-1 !min-h-11 !px-3" disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden /> Anterior
            </button>
            <span className="whitespace-nowrap text-sm font-bold text-[var(--dim)]">
              {page + 1} / {fmtNum(pageCount)}
            </span>
            <button
              type="button" className="btn-ghost min-w-0 flex-1 !min-h-11 !px-3" disabled={page >= pageCount - 1}
              onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
            >
              Siguiente <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
          </nav>
        ) : null}
      </div>
      )}
    </div>
  );
}


function Tools() {
  const [rm, setRm] = useState({ weight: "100", reps: "5" });
  const w = Number(rm.weight.replace(",", ".")) || 0;
  const r = Math.min(30, Math.max(1, Number(rm.reps) || 1));
  const epley = w * (1 + r / 30);
  const brzycki = r < 37 ? (w * 36) / (37 - r) : 0;
  const [mac, setMac] = useState({ sex: "hombre", age: "30", height: "178", weight: "80", activity: "1.55", goal: "mantener" });
  const mw = Number(mac.weight.replace(",", ".")) || 0;
  const mh = Number(mac.height) || 0;
  const ma = Number(mac.age) || 0;
  const bmr = mac.sex === "hombre" ? 10 * mw + 6.25 * mh - 5 * ma + 5 : 10 * mw + 6.25 * mh - 5 * ma - 161;
  const tdee = bmr * (Number(mac.activity) || 1.55);
  const targetKcal = Math.round(tdee + (mac.goal === "volumen" ? 300 : mac.goal === "definicion" ? -450 : 0));
  const protein = Math.round(mw * 2);
  const fat = Math.round((targetKcal * 0.25) / 9);
  const carbs = Math.max(0, Math.round((targetKcal - protein * 4 - fat * 9) / 4));
  const [rir, setRir] = useState(2);
  const rpe = 10 - rir;
  const num = (n: number) => n.toLocaleString("es-ES", { maximumFractionDigits: 1 });
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <article className="card slash p-6">
        <Calculator className="h-7 w-7 text-[var(--accent)]" aria-hidden />
        <h3 className="font-display mt-3 text-xl font-black uppercase italic">Calculadora 1RM</h3>
        <p className="mt-1 text-sm text-[var(--dim)]">Estima tu repetición máxima a partir de una serie.</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Field label="Peso (kg)">
            <input className="input" inputMode="decimal" value={rm.weight}
              onChange={(e) => setRm({ ...rm, weight: e.target.value })} />
          </Field>
          <Field label="Repeticiones">
            <input className="input" inputMode="numeric" value={rm.reps}
              onChange={(e) => setRm({ ...rm, reps: e.target.value })} />
          </Field>
        </div>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-[var(--dim)]">1RM estimado (Epley)</dt><dd className="font-black text-[var(--accent)]">{num(epley)} kg</dd></div>
          <div className="flex justify-between"><dt className="text-[var(--dim)]">1RM estimado (Brzycki)</dt><dd className="font-black">{num(brzycki)} kg</dd></div>
          {[90, 80, 70, 60].map((pct) => (
            <div key={pct} className="flex justify-between border-t border-[var(--border)] pt-2">
              <dt className="text-[var(--dim)]">{pct}% del 1RM</dt><dd className="font-bold">{num((epley * pct) / 100)} kg</dd>
            </div>
          ))}
        </dl>
      </article>
      <article className="card slash p-6">
        <Flame className="h-7 w-7 text-[var(--accent)]" aria-hidden />
        <h3 className="font-display mt-3 text-xl font-black uppercase italic">Calorías y macros</h3>
        <p className="mt-1 text-sm text-[var(--dim)]">Punto de partida orientativo según tu objetivo.</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Field label="Sexo">
            <select className="input" value={mac.sex} onChange={(e) => setMac({ ...mac, sex: e.target.value })}>
              <option value="hombre">Hombre</option><option value="mujer">Mujer</option>
            </select>
          </Field>
          <Field label="Edad">
            <input className="input" inputMode="numeric" value={mac.age} onChange={(e) => setMac({ ...mac, age: e.target.value })} />
          </Field>
          <Field label="Altura (cm)">
            <input className="input" inputMode="numeric" value={mac.height} onChange={(e) => setMac({ ...mac, height: e.target.value })} />
          </Field>
          <Field label="Peso (kg)">
            <input className="input" inputMode="decimal" value={mac.weight} onChange={(e) => setMac({ ...mac, weight: e.target.value })} />
          </Field>
          <Field label="Actividad">
            <select className="input" value={mac.activity} onChange={(e) => setMac({ ...mac, activity: e.target.value })}>
              <option value="1.2">Sedentario</option>
              <option value="1.375">Ligera (1-3 días)</option>
              <option value="1.55">Moderada (3-5 días)</option>
              <option value="1.725">Alta (6-7 días)</option>
              <option value="1.9">Atleta / trabajo físico</option>
            </select>
          </Field>
          <Field label="Objetivo">
            <select className="input" value={mac.goal} onChange={(e) => setMac({ ...mac, goal: e.target.value })}>
              <option value="volumen">Volumen (+300)</option>
              <option value="mantener">Mantenimiento</option>
              <option value="definicion">Definición (-450)</option>
            </select>
          </Field>
        </div>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-[var(--dim)]">Mantenimiento aprox.</dt><dd className="font-bold">{fmtNum(Math.round(tdee))} kcal</dd></div>
          <div className="flex justify-between"><dt className="text-[var(--dim)]">Objetivo diario</dt><dd className="font-black text-[var(--accent)]">{fmtNum(targetKcal)} kcal</dd></div>
          <div className="flex justify-between border-t border-[var(--border)] pt-2"><dt className="text-[var(--dim)]">Proteína</dt><dd className="font-bold">{protein} g</dd></div>
          <div className="flex justify-between"><dt className="text-[var(--dim)]">Carbohidratos</dt><dd className="font-bold">{carbs} g</dd></div>
          <div className="flex justify-between"><dt className="text-[var(--dim)]">Grasas</dt><dd className="font-bold">{fat} g</dd></div>
        </dl>
      </article>
      <article className="card slash p-6">
        <Gauge className="h-7 w-7 text-[var(--accent)]" aria-hidden />
        <h3 className="font-display mt-3 text-xl font-black uppercase italic">Conversor RIR / RPE</h3>
        <p className="mt-1 text-sm text-[var(--dim)]">Repeticiones en reserva y esfuerzo percibido.</p>
        <div className="mt-5">
          <Field label={`RIR: ${rir} repeticiones en reserva`}>
            <input type="range" min={0} max={5} step={1} value={rir} aria-label="Repeticiones en reserva"
              className="w-full accent-[#ffd400]" onChange={(e) => setRir(Number(e.target.value))} />
          </Field>
        </div>
        <p className="mt-4 text-center">
          <span className="font-display text-5xl font-black italic text-[var(--accent)]">RPE {rpe}</span>
        </p>
        <ul className="mt-4 space-y-2 text-sm text-[var(--dim)]">
          <li><strong className="text-white">RIR 0 / RPE 10:</strong> fallo muscular, no sale otra repetición.</li>
          <li><strong className="text-white">RIR 1-2 / RPE 8-9:</strong> zona habitual de trabajo efectivo en hipertrofia.</li>
          <li><strong className="text-white">RIR 3+ / RPE ≤7:</strong> series de calentamiento, técnica o descarga.</li>
        </ul>
      </article>
      <p className="text-xs text-[var(--dim)] lg:col-span-3">
        Herramientas orientativas: no sustituyen la valoración individual de Oscar ni el consejo sanitario.
        En tu asesoría 1:1, cargas, calorías y macros se ajustan con tus datos reales y tu progreso.
      </p>
    </div>
  );
}

export function Home({ site, go }: { site: PublicSite; go: Go }) {
  const c = site.content;
  const instagram = (c.instagram || "oscar89_fit").replace(/^@/, "");
  const library = site.exerciseLibrary;
  const fmt = fmtNum;
  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <img
          src={heroImg}
          alt="Atleta entrenando con barra en un gimnasio oscuro"
          className="absolute inset-0 h-full w-full object-cover object-[center_20%] opacity-55"
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/35 to-[var(--bg)]" />
        <div aria-hidden className="diag-lines absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-6 sm:pb-16 sm:pt-12">
          <div aria-hidden className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-[rgba(255,212,0,.10)] blur-3xl" />
          <img
            src={logo}
            alt="ON TRAINING — Entrenamiento, nutrición, resultados"
            className="rise relative w-[min(58vw,300px)] drop-shadow-[0_14px_34px_rgba(0,0,0,.75)]"
          />
          <h1 className="rise rise-1 font-display relative mt-6 max-w-3xl text-[42px] font-black uppercase italic leading-[0.98] tracking-tight sm:text-7xl">
            {c.heroTitle || "Entrena con un plan. Come con un objetivo."}
          </h1>
          <p className="rise rise-2 relative mt-6 inline-flex flex-wrap items-center gap-2 rounded-full border border-[rgba(255,212,0,.55)] bg-black/60 px-4 py-2 text-[13px] font-black uppercase tracking-wide backdrop-blur">
            <Sparkles className="h-4 w-4 text-[var(--accent)]" aria-hidden />
            Asesoría online personalizada 1:1 · desde 70 €/mes · sin permanencia
          </p>
          <p className="rise rise-2 mt-4 max-w-2xl text-base leading-relaxed text-[#d8dade] sm:text-lg">
            {c.heroText}
          </p>
          <div className="rise rise-3 mt-8 flex flex-wrap gap-3">
            <button type="button" className="btn-primary" onClick={() => go("solicitar")}>
              <span>Solicitar asesoría</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
            <button type="button" className="btn-ghost" onClick={() => go("acceso")}>
              <Lock className="h-4 w-4 text-[var(--accent)]" aria-hidden /> Acceso clientes
            </button>
            <button type="button" className="btn-ghost" onClick={() => go("servicios")}>
              <Wallet className="h-4 w-4 text-[var(--accent)]" aria-hidden /> Ver planes y precios
            </button>
            <button type="button" className="btn-ghost" onClick={() => go("biblioteca")}>
              <LibraryBig className="h-4 w-4 text-[var(--accent)]" aria-hidden /> Biblioteca de ejercicios
            </button>
          </div>
          {site.services.length ? (
            <div className="rise rise-3 relative mt-9">
              <p className="mb-2.5 text-[12px] font-black uppercase tracking-[0.22em] text-[var(--metal)]">
                Planes 1:1 · pago por transferencia o efectivo
              </p>
              <ul className="grid max-w-3xl grid-cols-2 gap-2.5 lg:grid-cols-4" aria-label="Planes y precios">
                {site.services.map((svc) => (
                  <li key={svc.id}>
                    <button type="button" onClick={() => go(`solicitar:${svc.id}`)}
                      aria-label={`Elegir ${svc.name} por ${fmtEur(svc.priceEur)}`}
                      className={`block w-full rounded-[12px] border px-4 py-3.5 text-left backdrop-blur transition hover:border-[var(--accent)] ${svc.durationMonths === 3 ? "border-[var(--accent)] bg-[rgba(255,212,0,.10)]" : "border-[rgba(255,255,255,.16)] bg-black/55"}`}>
                      <span className="block text-[11px] font-black uppercase tracking-[0.16em] text-[var(--metal)]">
                        {svc.durationMonths === 12 ? "1 año" : svc.durationMonths === 1 ? "1 mes" : `${svc.durationMonths} meses`}
                        {svc.durationMonths === 3 ? " · equilibrado" : ""}
                      </span>
                      <span className="font-display mt-1 block text-2xl font-black italic text-[var(--accent)]">
                        {fmtEur(svc.priceEur)}
                      </span>
                      <span className="mt-0.5 block text-xs font-bold text-[#d8dade]">
                        {(svc.priceEur / (svc.durationMonths || 1)).toLocaleString("es-ES", { maximumFractionDigits: 2 })} €/mes · elegir →
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <dl className="relative mt-8 grid max-w-3xl grid-cols-2 gap-px overflow-hidden rounded-[var(--radius)] border border-[rgba(255,255,255,.14)] bg-[rgba(255,255,255,.14)] sm:grid-cols-4">
            {[
              { value: fmt(library.baseTotal), label: "Ejercicios base curados" },
              { value: fmt(library.total), label: "Variantes etiquetadas" },
              { value: `${library.groups.length} · ${library.equipments.length}`, label: "Grupos · equipamientos" },
              { value: "1:1", label: "Asesoría personalizada" },
            ].map((stat) => (
              <div key={stat.label} className="bg-[rgba(8,8,9,.90)] px-4 py-4 backdrop-blur">
                <dd className="font-display text-2xl font-black italic text-[var(--accent)] sm:text-3xl">
                  {stat.value}
                </dd>
                <dt className="mt-1 text-[11px] font-black uppercase tracking-[0.14em] text-[var(--metal)]">
                  {stat.label}
                </dt>
              </div>
            ))}
          </dl>
          <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] font-bold uppercase tracking-wider text-[var(--metal)]">
            <span className="inline-flex items-center gap-1.5"><Dumbbell className="h-4 w-4 text-[var(--accent)]" aria-hidden /> Entrenamiento</span>
            <span className="inline-flex items-center gap-1.5"><Salad className="h-4 w-4 text-[var(--accent)]" aria-hidden /> Nutrición</span>
            <span className="inline-flex items-center gap-1.5"><LineChart className="h-4 w-4 text-[var(--accent)]" aria-hidden /> Seguimiento</span>
            <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden /> Área privada</span>
          </p>
        </div>
      </section>

      {/* PLATAFORMA */}
      <section id="plataforma" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-14">
        <SectionHead
          kicker="La plataforma"
          title="Mucho más que una web"
          sub="ON TRAINING es una plataforma completa y funcional: solicitud con código OT, área privada con tu plan y tu progreso, y panel para que Oscar lo gestione todo. Tócala aquí mismo en la demo interactiva."
        />
        <InteractiveDemo go={go} />
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Target, t: "Plan a tu medida", d: "Objetivo, experiencia, disponibilidad y material: el plan se construye contigo." },
            { icon: LineChart, t: "Progreso visible", d: "Peso, cintura, sesiones y revisiones en tu área privada, siempre a mano." },
            { icon: RefreshCw, t: "Ajustes reales", d: "Cargas, ejercicios y pautas se adaptan según tu evolución." },
            { icon: ShieldCheck, t: "Datos protegidos", d: "Cada cliente accede solo a lo suyo, con su cuenta personal." },
          ].map((item) => (
            <li key={item.t} className="card p-5">
              <item.icon className="h-6 w-6 text-[var(--accent)]" aria-hidden />
              <h3 className="font-display mt-3 text-base font-black uppercase italic">{item.t}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{item.d}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* SERVICIOS */}
      <section id="servicios" className="texture scroll-mt-24 border-y border-[var(--border)]">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <SectionHead
            kicker="Planes y precios"
            title="Asesoría 1:1, precio claro"
            sub="Entrenamiento, nutrición y seguimiento personalizados en todos los planes. Sin permanencia más allá del plan elegido y sin pagos online: se paga por transferencia bancaria o en efectivo directamente con Oscar tras tu solicitud."
          />
          {site.services.length ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {site.services.map((s) => (
                <ServiceCard key={s.id} service={s} go={go} featured={s.durationMonths === 3} />
              ))}
            </div>
          ) : (
            <Empty title="Planes en preparación" body="Envía tu solicitud y Oscar te contará las opciones." />
          )}
          <div className="card mt-6 flex flex-wrap items-center gap-4 p-5">
            <Wallet className="h-7 w-7 shrink-0 text-[var(--accent)]" aria-hidden />
            <p className="min-w-60 flex-1 text-sm leading-relaxed text-[#d8dade]">
              <strong className="text-white">Pago por transferencia bancaria o en efectivo.</strong>{" "}
              Envías la solicitud, Oscar valora tu caso y te pasa las instrucciones de pago.
              Al registrarse tu pago, se activa tu área privada con tu plan.
            </p>
            <button type="button" className="btn-primary !min-h-11" onClick={() => go("solicitar")}>
              <span>Solicitar asesoría</span>
            </button>
          </div>
        </div>
      </section>

      {/* BIBLIOTECA DE EJERCICIOS */}
      <section id="biblioteca" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-14">
        <SectionHead
          kicker="Biblioteca de ejercicios"
          title={`${fmt(library.distinctBaseNames)} ejercicios base distintos, con ficha`}
          sub={`El catálogo con el que Oscar construye tu plan, sin inflar cifras: ${fmt(library.baseTotal)} ejercicios base curados en ${library.groups.length} grupos musculares (${fmt(library.distinctBaseNames)} nombres distintos), cada uno con músculos, articulaciones, técnica paso a paso, errores comunes y alternativas; más ${fmt(library.total)} variantes de equipamiento y ejecución, etiquetadas como variantes.`}
        />
        <LibraryBrowser library={library} />
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" className="btn-primary" onClick={() => go("solicitar")}>
            <span>Quiero mi plan</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </button>
          <button type="button" className="btn-ghost" onClick={() => go("metodologia")}>
            Cómo trabajamos
          </button>
        </div>
      </section>

      {/* METODOLOGÍA */}
      <section id="metodologia" className="texture scroll-mt-24 border-y border-[var(--border)]">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <SectionHead kicker="Metodología" title="Así trabajamos" />
          <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: ClipboardList, t: "1 · Solicitud", d: "Cuéntanos tu objetivo, experiencia, equipamiento y el plan que te encaja. Oscar lo revisa personalmente." },
              { icon: Target, t: "2 · Valoración inicial", d: "Oscar valora tu caso, acordáis el plan y el pago por transferencia o efectivo, y se activa tu área privada." },
              { icon: Dumbbell, t: "3 · Plan personalizado", d: "Entrenamiento y nutrición construidos para tu objetivo, tu nivel y el material del que dispones." },
              { icon: RefreshCw, t: "4 · Seguimiento y ajustes", d: "Revisiones periódicas: cargas, ejercicios y pautas se adaptan según tu progreso real." },
            ].map((step) => (
              <li key={step.t} className="card p-6">
                <step.icon className="h-7 w-7 text-[var(--accent)]" aria-hidden />
                <h3 className="font-display mt-4 text-lg font-black uppercase italic">{step.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{step.d}</p>
              </li>
            ))}
          </ol>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            <figure className="relative overflow-hidden rounded-[var(--radius)] border border-[var(--border)]">
              <img src={rowImg} alt="Remo con mancuerna en un gimnasio" className="h-56 w-full object-cover sm:h-64" loading="lazy" />
              <figcaption className="absolute bottom-0 left-0 bg-black/70 px-4 py-2 text-[12px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">
                Entrenamiento con criterio
              </figcaption>
            </figure>
            <figure className="relative overflow-hidden rounded-[var(--radius)] border border-[var(--border)]">
              <img src={mealImg} alt="Comidas preparadas con pollo, arroz y verduras" className="h-56 w-full object-cover sm:h-64" loading="lazy" />
              <figcaption className="absolute bottom-0 left-0 bg-black/70 px-4 py-2 text-[12px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">
                Nutrición que encaja contigo
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* SOBRE OSCAR */}
      <section id="oscar" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-14">
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_380px]">
          <div>
            <SectionHead kicker="Sobre Oscar" title={c.aboutTitle || "Soy Oscar, entrenador online"} />
            <Paragraphs text={c.aboutText || ""} className="max-w-2xl text-[15px] text-[#d8dade]" />
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={IG_URL} target="_blank" rel="noreferrer" className="btn-ghost">
                <Instagram className="h-4 w-4 text-[var(--accent)]" aria-hidden />
                @{instagram}
              </a>
              <button type="button" className="btn-primary" onClick={() => go("solicitar")}>
                <span>Empezar mi solicitud</span>
              </button>
            </div>
          </div>
          <div className="card slash p-6">
            <p className="text-[12px] font-black uppercase tracking-[0.24em] text-[var(--accent)]">
              Trabajar con Oscar incluye
            </p>
            <ul className="mt-4 space-y-3">
              {[
                "Plan de entrenamiento por días, con series, repeticiones y descansos",
                "Pautas de nutrición según el servicio que acordéis",
                "Área privada para registrar sesiones y progreso",
                "Revisiones con respuesta y ajustes del plan",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <button type="button" className="btn-ghost mt-6 w-full" onClick={() => go("biblioteca")}>
              <LibraryBig className="h-4 w-4 text-[var(--accent)]" aria-hidden />
              Explorar la biblioteca
            </button>
          </div>
        </div>
      </section>

      {/* RESULTADOS / TESTIMONIOS */}
      <section id="resultados" className="texture scroll-mt-24 border-y border-[var(--border)]">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <SectionHead
            kicker="Resultados y testimonios"
            title="Lo que cuentan los clientes"
            sub="Solo publicamos testimonios reales y autorizados por cada cliente."
          />
          {c.resultsText ? (
            <Paragraphs text={c.resultsText} className="mb-8 max-w-3xl text-[15px] text-[#d8dade]" />
          ) : null}
          {site.testimonials.length ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {site.testimonials.map((t) => (
                <figure key={t.id} className="card p-6">
                  <MessageSquareQuote className="h-6 w-6 text-[var(--accent)]" aria-hidden />
                  <blockquote className="mt-3 text-[15px] leading-relaxed">«{t.text}»</blockquote>
                  <figcaption className="mt-4 text-sm">
                    <span className="font-extrabold">{t.author}</span>
                    {t.roleLabel ? <span className="text-[var(--dim)]"> · {t.roleLabel}</span> : null}
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <Empty
              title="Próximamente"
              body="Estamos recogiendo los primeros testimonios autorizados. Cuando estén publicados, aparecerán aquí tal y como los escriban los clientes."
            />
          )}
        </div>
      </section>

      {/* HERRAMIENTAS */}
      <section id="herramientas" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-14">
        <SectionHead
          kicker="Herramientas gratuitas"
          title="Calcula antes de entrenar"
          sub="1RM, calorías y macros, y conversor RIR/RPE: las mismas referencias que usamos dentro de la asesoría, en versión orientativa."
        />
        <Tools />
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-14">
        <SectionHead kicker="Preguntas frecuentes" title="Antes de empezar" />
        <div className="grid gap-4 lg:grid-cols-2">
          {parseFaq(c.faqText || "").map(([question, answer]) => (
            <details key={question} className="card group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-display text-base font-black uppercase italic [&::-webkit-details-marker]:hidden">
                {question}
                <Zap className="h-4 w-4 shrink-0 text-[var(--accent)] transition group-open:rotate-45" aria-hidden />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">{answer}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CONTACTO / CTA */}
      <section id="contacto" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-14">
        <div className="card slash p-7 sm:p-10">
          <p className="text-[13px] font-black uppercase tracking-[0.22em] text-[var(--accent)]">Contacto</p>
          <h2 className="font-display mt-2 max-w-2xl text-3xl font-black uppercase italic leading-tight sm:text-4xl">
            ¿Empezamos a trabajar en tu objetivo?
          </h2>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[var(--dim)]">
            Envía tu solicitud en dos minutos y Oscar la revisará personalmente. Si prefieres,
            escríbele directamente por Instagram. ¿Ya eres cliente? Entra en tu área privada.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button type="button" className="btn-primary" onClick={() => go("solicitar")}>
              <span>Solicitar asesoría</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
            <button type="button" className="btn-ghost" onClick={() => go("acceso")}>
              <Lock className="h-4 w-4 text-[var(--accent)]" aria-hidden /> Acceso clientes
            </button>
            <a href={IG_URL} target="_blank" rel="noreferrer" className="btn-ghost">
              <Instagram className="h-4 w-4 text-[var(--accent)]" aria-hidden /> @{instagram}
            </a>
            {c.contactEmail ? (
              <a href={`mailto:${c.contactEmail}`} className="btn-ghost">
                <Mail className="h-4 w-4 text-[var(--accent)]" aria-hidden /> {c.contactEmail}
              </a>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}


/* ---------------- Formulario multipaso ---------------- */
const GOALS = [
  "Ganar masa muscular", "Perder grasa", "Recomposición corporal",
  "Ganar fuerza", "Preparación de competición", "Mejorar mi forma física general", "Otro",
];
const EXPERIENCE = [
  "Estoy empezando (menos de 6 meses)", "6 meses – 2 años",
  "2 – 5 años", "Más de 5 años", "He competido o compito",
];
const AVAILABILITY = ["2 días por semana", "3 días por semana", "4 días por semana", "5 o más días por semana"];
const PLACES = ["Gimnasio completo", "Gimnasio básico", "En casa con material", "En casa sin material"];

function ChoiceGroup({
  label, options, value, onChange,
}: {
  label: string; options: string[]; value: string; onChange: (v: string) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-[13px] font-bold uppercase tracking-wide text-[var(--dim)]">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            aria-pressed={value === opt}
            onClick={() => onChange(opt)}
            className={`chip ${value === opt ? "chip-on" : ""} px-3.5 py-2 text-sm`}
          >
            {opt}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function RequestForm({
  site, go, initialServiceId,
}: { site: PublicSite; go: Go; initialServiceId: string | null }) {
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [doneCode, setDoneCode] = useState("");
  const [form, setForm] = useState({
    fullName: "", email: "", phone: "", age: "",
    goal: "", experience: "", availability: "", place: "",
    serviceId: initialServiceId ?? "", extra: "", health: "", consent: false, website: "",
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  const submit = useMutation({
    mutationFn: () =>
      api.submitRequest({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        age: form.age ? Number(form.age) : null,
        goal: form.goal,
        experience: form.experience,
        availability: form.availability,
        place: form.place,
        serviceId: form.serviceId || null,
        extra: form.extra.trim(),
        health: form.health.trim(),
        consent: form.consent,
        website: form.website,
      }),
    onSuccess: (data) => setDoneCode(data.code),
    onError: (e) => setError(errText(e)),
  });

  const stepError = useMemo(() => {
    if (step === 0) {
      if (form.fullName.trim().length < 2) return "Escribe tu nombre y apellidos.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return "Escribe un email válido.";
      if (form.age && (Number(form.age) < 14 || Number(form.age) > 99)) return "Revisa tu edad.";
    }
    if (step === 1 && !form.goal) return "Elige tu objetivo deportivo.";
    if (step === 3 && !form.consent) return "Acepta la política de privacidad para enviar.";
    return "";
  }, [step, form]);

  if (doneCode) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-[var(--accent)]">
          <Check className="h-8 w-8 text-[var(--accent)]" aria-hidden />
        </span>
        <h1 className="font-display mt-6 text-3xl font-black uppercase italic">Solicitud recibida</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[var(--dim)]">
          Gracias, {form.fullName.split(" ")[0]}. Tu solicitud ha quedado registrada con el código{" "}
          <strong className="text-[var(--accent)]">{doneCode}</strong>. Oscar la revisará, te
          contactará para la valoración inicial y te pasará las instrucciones de pago por
          transferencia bancaria o efectivo. Al registrarse tu pago se activa tu área privada.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" className="btn-primary" onClick={() => go("inicio")}>
            <span>Volver al inicio</span>
          </button>
          <a href={IG_URL} target="_blank" rel="noreferrer" className="btn-ghost">
            <Instagram className="h-4 w-4 text-[var(--accent)]" aria-hidden /> Seguir a Oscar
          </a>
        </div>
      </section>
    );
  }

  const steps = ["Tus datos", "Tu objetivo", "Tu disponibilidad", "Enviar"];
  return (
    <section className="mx-auto max-w-2xl px-4 py-10 sm:py-14">
      <SectionHead
        kicker="Solicitud de asesoría"
        title="Cuéntanos tu objetivo"
        sub="Cuatro pasos cortos. Oscar revisa personalmente cada solicitud."
      />
      <ol className="mb-8 flex gap-2" aria-label="Progreso del formulario">
        {steps.map((label, i) => (
          <li key={label} className="flex-1">
            <div className={`h-1.5 -skew-x-[24deg] rounded ${i <= step ? "bg-[var(--accent)]" : "bg-[#2a2b30]"}`} />
            <span className={`mt-2 block text-[11px] font-black uppercase tracking-wide ${i === step ? "text-[var(--accent)]" : "text-[var(--dim)]"}`}>
              {i + 1}. {label}
            </span>
          </li>
        ))}
      </ol>

      <form
        className="card p-6 sm:p-8"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          setError("");
          if (stepError) { setError(stepError); return; }
          if (step < 3) setStep(step + 1);
          else submit.mutate();
        }}
      >
        {/* Honeypot antispam */}
        <div aria-hidden className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
          <label>
            No rellenar
            <input {...FIELDS.submitRequest.website}
              tabIndex={-1} autoComplete="off" value={form.website}
              onChange={(e) => set({ website: e.target.value })}
            />
          </label>
        </div>

        {step === 0 ? (
          <div className="space-y-5">
            <Field label="Nombre y apellidos *">
              <input {...FIELDS.submitRequest.fullName} className="input" autoComplete="name" value={form.fullName}
                onChange={(e) => set({ fullName: e.target.value })} placeholder="Tu nombre completo" />
            </Field>
            <Field label="Email *">
              <input {...FIELDS.submitRequest.email} className="input" autoComplete="email" value={form.email}
                onChange={(e) => set({ email: e.target.value })} placeholder="tu@email.com" />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Teléfono (opcional)">
                <input {...FIELDS.submitRequest.phone} className="input" autoComplete="tel" value={form.phone}
                  onChange={(e) => set({ phone: e.target.value })} placeholder="600 000 000" />
              </Field>
              <Field label="Edad (opcional)">
                <input {...FIELDS.submitRequest.age} className="input" inputMode="numeric" value={form.age}
                  onChange={(e) => set({ age: e.target.value })} placeholder="28" />
              </Field>
            </div>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="space-y-6">
            <ChoiceGroup label="Objetivo deportivo *" options={GOALS} value={form.goal}
              onChange={(v) => set({ goal: v })} />
            <ChoiceGroup label="Experiencia entrenando" options={EXPERIENCE} value={form.experience}
              onChange={(v) => set({ experience: v })} />
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-6">
            <ChoiceGroup label="Disponibilidad semanal" options={AVAILABILITY} value={form.availability}
              onChange={(v) => set({ availability: v })} />
            <ChoiceGroup label="Lugar de entrenamiento" options={PLACES} value={form.place}
              onChange={(v) => set({ place: v })} />
            <fieldset>
              <legend className="mb-2 text-[13px] font-bold uppercase tracking-wide text-[var(--dim)]">
                Plan que te interesa
              </legend>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {site.services.map((s) => {
                  const selected = form.serviceId === s.id;
                  const months = s.durationMonths || 1;
                  const saving = s.priceEur && months > 1 ? 70 * months - s.priceEur : 0;
                  return (
                    <button key={s.id} type="button" aria-pressed={selected}
                      onClick={() => set({ serviceId: selected ? "" : s.id })}
                      className={`rounded-[10px] border p-4 text-left transition ${selected ? "border-[var(--accent)] bg-[rgba(255,212,0,.08)]" : "border-[var(--border)] bg-black/30 hover:border-[var(--accent)]"}`}>
                      <span className="block text-sm font-extrabold">{s.name}</span>
                      <span className="font-display mt-1 block text-2xl font-black italic text-[var(--accent)]">
                        {s.priceEur ? fmtEur(s.priceEur) : s.priceLabel}
                      </span>
                      {s.priceEur ? (
                        <span className="mt-0.5 block text-xs font-semibold text-[var(--dim)]">
                          {(s.priceEur / months).toLocaleString("es-ES", { maximumFractionDigits: 2 })} €/mes
                          {saving > 0 ? ` · ahorras ${fmtEur(saving)}` : ""}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-[var(--dim)]">
                Sin elegir también vale: Oscar te aconseja según tu objetivo. Pago por transferencia o efectivo tras la valoración.
              </p>
            </fieldset>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-5">
            <Field label="Estado de salud básico (opcional)"
              hint="Lesiones, molestias o limitaciones que Oscar deba tener en cuenta para entrenar con seguridad. Sin diagnósticos ni datos médicos sensibles.">
              <textarea {...FIELDS.submitRequest.health} className="input min-h-20" value={form.health}
                onChange={(e) => set({ health: e.target.value })}
                placeholder="Ej.: molestia leve en el hombro derecho al press; sin lesiones actuales…" />
            </Field>
            <Field label="Información adicional (opcional)">
              <textarea {...FIELDS.submitRequest.extra} className="input min-h-28" value={form.extra}
                onChange={(e) => set({ extra: e.target.value })}
                placeholder="Horarios, material disponible, dudas…" />
            </Field>
            <div className="rounded-[10px] border border-[var(--border)] bg-black/30 p-4 text-sm leading-relaxed text-[var(--dim)]">
              <p><strong className="text-[var(--text)]">{form.fullName}</strong> · {form.email}</p>
              <p>Objetivo: {form.goal || "—"}{form.experience ? ` · ${form.experience}` : ""}</p>
              <p>{[form.availability, form.place].filter(Boolean).join(" · ") || "Disponibilidad por concretar"}</p>
              <p>Plan: {(() => { const s = site.services.find((x) => x.id === form.serviceId); return s ? `${s.name} · ${s.priceEur ? fmtEur(s.priceEur) : s.priceLabel} (transferencia o efectivo)` : "A aconsejar por Oscar"; })()}</p>
            </div>
            <label className="flex items-start gap-3 text-sm leading-relaxed">
              <input type="checkbox" aria-label="Acepto la política de privacidad" className="mt-1 h-5 w-5 shrink-0 accent-[#ffd400]"
                checked={form.consent} onChange={(e) => set({ consent: e.target.checked })} />
              <span>
                He leído y acepto la{" "}
                <button type="button" className="font-bold text-[var(--accent)] underline"
                  onClick={() => go("privacidad")}>
                  política de privacidad
                </button>{" "}
                y consiento que ON TRAINING trate mis datos para responder a mi solicitud. *
              </span>
            </label>
          </div>
        ) : null}

        {error ? <div className="mt-5"><ErrorBox message={error} /></div> : null}

        <div className="mt-7 flex flex-wrap gap-3">
          {step > 0 ? (
            <button type="button" className="btn-ghost" onClick={() => { setError(""); setStep(step - 1); }}>
              <ArrowLeft className="h-4 w-4" aria-hidden /> Atrás
            </button>
          ) : null}
          <button type="submit" className="btn-primary flex-1 sm:flex-none" disabled={submit.isPending}>
            <span>{step < 3 ? "Continuar" : submit.isPending ? "Enviando…" : "Enviar solicitud"}</span>
            {step < 3 ? <ArrowRight className="h-4 w-4" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
          </button>
        </div>
        <p className="mt-4 flex items-center gap-1.5 text-xs text-[var(--dim)]">
          <ShieldCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden />
          Tus datos solo se usan para responder a tu solicitud. Sin pagos online en esta web.
        </p>
      </form>
    </section>
  );
}

/* ---------------- Páginas legales ---------------- */
export function LegalPage({ kind, site, go }: { kind: string; site: PublicSite; go: Go }) {
  const c = site.content;
  const pending = "pendiente de completar por Oscar";
  const owner = c.legalName || `Oscar (${pending}: nombre legal completo)`;
  const taxId = c.taxId || pending;
  const address = c.address || pending;
  const email = c.contactEmail || pending;
  const titles: Record<string, string> = {
    aviso: "Aviso legal", privacidad: "Política de privacidad", cookies: "Política de cookies",
  };
  return (
    <section className="mx-auto max-w-3xl px-4 py-12">
      <SectionHead kicker="Legal" title={titles[kind] ?? "Legal"} />
      <div className="card space-y-5 p-6 text-[15px] leading-relaxed text-[#d8dade] sm:p-8">
        {kind === "aviso" ? (
          <>
            <p><strong className="text-white">Titular:</strong> {owner}, titular de la marca ON TRAINING.</p>
            <p><strong className="text-white">NIF:</strong> {taxId}. <strong className="text-white">Dirección:</strong> {address}. <strong className="text-white">Email de contacto:</strong> {email}.</p>
            <p>Este sitio presenta los servicios de asesoría deportiva online de ON TRAINING y permite solicitar información mediante un formulario. No se realizan pagos online a través de esta web: la contratación se acuerda directamente con Oscar y el pago se realiza por transferencia bancaria o en efectivo. Planes de asesoría online personalizada 1:1: 70 € / 1 mes, 180 € / 3 meses, 350 € / 6 meses y 500 € / 1 año, sin permanencia más allá del plan elegido.</p>
            <p>Los contenidos de entrenamiento y nutrición tienen carácter general y no sustituyen el consejo de profesionales sanitarios. Antes de iniciar un programa de ejercicio, especialmente si tienes alguna condición de salud, consulta con tu médico.</p>
            <p>El logotipo ON TRAINING y los textos de este sitio pertenecen a su titular. No está permitida su reproducción sin autorización.</p>
          </>
        ) : null}
        {kind === "privacidad" ? (
          <>
            <p><strong className="text-white">Responsable:</strong> {owner} (ON TRAINING). Contacto: {email}.</p>
            <p><strong className="text-white">Datos que tratamos:</strong> los que nos facilitas en el formulario de solicitud (nombre, email, teléfono, edad, objetivo, experiencia, disponibilidad y lugar de entrenamiento) y, si te conviertes en cliente, los de tu área privada (plan, sesiones, progreso y revisiones).</p>
            <p><strong className="text-white">Finalidad y base legal:</strong> responder a tu solicitud y, en su caso, prestar el servicio de asesoría contratado, con tu consentimiento y en ejecución de esa relación. No te pedimos información médica sensible en el formulario.</p>
            <p><strong className="text-white">Conservación:</strong> las solicitudes se conservan mientras sean necesarias para atenderlas; los datos de clientes, durante la relación y los plazos legales aplicables.</p>
            <p><strong className="text-white">Cesiones:</strong> no cedemos tus datos a terceros salvo obligación legal o proveedores técnicos necesarios para alojar la plataforma.</p>
            <p><strong className="text-white">Tus derechos:</strong> acceso, rectificación, supresión, oposición, limitación y portabilidad, escribiendo a {email}. También puedes reclamar ante la Agencia Española de Protección de Datos (www.aepd.es).</p>
          </>
        ) : null}
        {kind === "cookies" ? (
          <>
            <p>Esta web no utiliza cookies de publicidad ni de analítica de terceros. Solo guarda en tu navegador los datos técnicos imprescindibles para que funcione: tu sesión si inicias sesión en el área privada (almacenamiento local) y tus preferencias de navegación.</p>
            <p>Esos datos no se comparten con terceros y puedes borrarlos en cualquier momento desde los ajustes de tu navegador o cerrando sesión. Si en el futuro se añaden herramientas de analítica, esta política se actualizará y se pedirá tu consentimiento cuando sea necesario.</p>
          </>
        ) : null}
        <p className="text-sm text-[var(--dim)]">
          Los datos marcados como «{pending}» debe completarlos Oscar desde el panel administrativo antes de publicar la web en un dominio propio.
        </p>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className="btn-ghost" onClick={() => go("inicio")}>
          <ArrowLeft className="h-4 w-4" aria-hidden /> Volver al inicio
        </button>
        <button type="button" className="btn-primary" onClick={() => go("solicitar")}>
          <span>Solicitar asesoría</span>
        </button>
      </div>
    </section>
  );
}

export function NotFound({ go }: { go: Go }) {
  return (
    <section className="mx-auto max-w-2xl px-4 py-20 text-center">
      <Sparkles className="mx-auto h-10 w-10 text-[var(--accent)]" aria-hidden />
      <h1 className="font-display mt-4 text-3xl font-black uppercase italic">Página no encontrada</h1>
      <p className="mt-3 text-[var(--dim)]">La página que buscas no existe o se ha movido.</p>
      <button type="button" className="btn-primary mt-7" onClick={() => go("inicio")}>
        <span>Ir al inicio</span>
      </button>
      <p className="mt-6 flex items-center justify-center gap-1.5 text-sm text-[var(--dim)]">
        <UserRound className="h-4 w-4" aria-hidden /> ¿Eres cliente?
        <button type="button" className="font-bold text-[var(--accent)] underline" onClick={() => go("acceso")}>
          Accede a tu área privada
        </button>
      </p>
    </section>
  );
}
