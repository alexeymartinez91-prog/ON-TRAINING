import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import type { ApiResponse } from "./api";
import { api } from "./api";

export type PublicSite = ApiResponse<typeof api, "getPublicSite">;
export type Service = PublicSite["services"][number];
export type Testimonial = PublicSite["testimonials"][number];
export type Profile = ApiResponse<typeof api, "me">["profile"];
export type Client = ApiResponse<typeof api, "listClients">["clients"][number];
export type RequestRow = ApiResponse<typeof api, "listRequests">["requests"][number];
export type Exercise = ApiResponse<typeof api, "searchExercises">["exercises"][number];
export type Bundle = ApiResponse<typeof api, "clientDashboard">["bundle"];
export type Plan = Bundle["plans"][number];
export type Notification = ApiResponse<typeof api, "clientDashboard">["notifications"][number];

export const REQUEST_STATUS: Record<string, string> = {
  nueva: "Nueva", contactada: "Contactada", en_revision: "En revisión",
  aceptada: "Aceptada", descartada: "Descartada",
};
export const CLIENT_STATUS: Record<string, string> = {
  activo: "Activo", pausado: "Pausado", inactivo: "Inactivo",
};
export const TESTIMONIAL_STATUS: Record<string, string> = {
  borrador: "Borrador", aprobado: "Aprobado", publicado: "Publicado",
};

export function fmtDate(value: string): string {
  if (!value) return "—";
  const d = value.length <= 10 ? new Date(`${value}T00:00:00`) : new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });
}
export function fmtDateTime(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("es-ES", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });
}
/** Miles con punto, formato español, sin depender del ICU del navegador. */
export function fmtNum(n: number): string {
  return String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
export function todayISO(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function errText(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "Algo ha fallado. Inténtalo de nuevo.";
}

export function Field({
  label, children, hint,
}: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-bold uppercase tracking-wide text-[var(--dim)]">
        {label}
      </span>
      {children}
      {hint ? <span className="mt-1 block text-xs text-[var(--dim)]">{hint}</span> : null}
    </label>
  );
}

export function SectionHead({
  kicker, title, sub,
}: { kicker: string; title: string; sub?: string }) {
  return (
    <div className="mb-8">
      <p className="mb-2 flex items-center gap-2 text-[13px] font-black uppercase tracking-[0.22em] text-[var(--accent)]">
        <span aria-hidden className="inline-block h-[3px] w-8 -skew-x-[24deg] bg-[var(--accent)]" />
        {kicker}
      </p>
      <h2 className="font-display text-3xl font-black uppercase italic leading-[1.05] sm:text-4xl">
        {title}
      </h2>
      {sub ? <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[var(--dim)]">{sub}</p> : null}
    </div>
  );
}

export function Empty({ title, body }: { title: string; body?: string }) {
  return (
    <div className="diag-lines rounded-[var(--radius)] border border-dashed border-[#33343a] px-5 py-10 text-center">
      <p className="font-display text-lg font-extrabold uppercase italic">{title}</p>
      {body ? <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--dim)]">{body}</p> : null}
    </div>
  );
}

export function Loading({ label = "Cargando…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-[var(--dim)]" role="status">
      <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" aria-hidden />
      <span className="text-sm font-semibold">{label}</span>
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-[10px] border border-[rgba(255,90,78,.45)] bg-[rgba(255,90,78,.1)] px-4 py-3 text-sm font-semibold text-[#ffb3ab]">
      {message}
    </p>
  );
}

export function OkBox({ message }: { message: string }) {
  return (
    <p role="status" className="rounded-[10px] border border-[rgba(61,220,132,.4)] bg-[rgba(61,220,132,.1)] px-4 py-3 text-sm font-semibold text-[#a9f0c9]">
      {message}
    </p>
  );
}

export function StatusPill({ value, map }: { value: string; map: Record<string, string> }) {
  const hot = value === "nueva" || value === "publicado" || value === "activo" || value === "completada";
  const warn = value === "en_revision" || value === "pausado" || value === "pendiente" || value === "aprobado";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-black uppercase tracking-wide ${
        hot
          ? "bg-[var(--accent)] text-black"
          : warn
            ? "border border-[var(--accent)] text-[var(--accent)]"
            : "border border-[#3a3b41] text-[var(--dim)]"
      }`}
    >
      {map[value] ?? value}
    </span>
  );
}

export function Paragraphs({ text, className = "" }: { text: string; className?: string }) {
  return (
    <div className={className}>
      {text.split(/\n{2,}/).map((p, i) => (
        <p key={i} className="mb-3 whitespace-pre-line leading-relaxed last:mb-0">{p}</p>
      ))}
    </div>
  );
}

export const PAYMENT_STATUS: Record<string, string> = {
  pendiente: "Pago pendiente", pagado: "Pagado", vencido: "Vencido",
};
export function fmtEur(n: number): string {
  return `${n.toLocaleString("es-ES", { maximumFractionDigits: 2 })} €`;
}
export function daysUntil(date: string): number | null {
  if (!date) return null;
  const d = new Date(`${date}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - today.getTime()) / 86400000);
}
