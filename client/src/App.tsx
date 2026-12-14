import { useCallback, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Instagram, LogOut, Menu, UserRound, X } from "lucide-react";
import { api } from "./api";
import logo from "./assets/logo.png";
import { Home, LegalPage, NotFound, RequestForm } from "./Public";
import { AuthScreen, ClientArea } from "./ClientArea";
import { AdminPanel } from "./Admin";
import { ErrorBox, Loading, errText, type Profile } from "./ui";

const TOKEN_KEY = "on-training-token";
const COOKIE_KEY = "on-training-cookie-notice";
const SECTIONS = ["plataforma", "servicios", "biblioteca", "herramientas", "metodologia", "oscar", "resultados", "faq", "contacto"];

function parseHash(): string {
  const raw = window.location.hash.replace(/^#\/?/, "");
  return raw || "inicio";
}

function scrollTopInstant() {
  // The app scrolls inside the shell root element, not the window.
  const scroller = document.querySelector<HTMLElement>(".hatch-space-root");
  const root = document.documentElement;
  const previous = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";
  if (scroller) scroller.style.scrollBehavior = "auto";
  const toTop = () => {
    window.scrollTo(0, 0);
    if (scroller) scroller.scrollTop = 0;
    // Whatever element the shell actually scrolls, it is an ancestor of <main>.
    let node: HTMLElement | null = document.querySelector("main");
    while (node) {
      if (node.scrollTop > 0) node.scrollTop = 0;
      node = node.parentElement;
    }
    if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
  };
  toTop();
  setTimeout(toTop, 80);
  requestAnimationFrame(() => {
    toTop();
    root.style.scrollBehavior = previous;
    if (scroller) scroller.style.scrollBehavior = "";
  });
}

function scrollToSection(id: string) {
  const root = document.documentElement;
  const previous = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";
  document.getElementById(id)?.scrollIntoView({ behavior: "auto" });
  requestAnimationFrame(() => {
    root.style.scrollBehavior = previous;
  });
}

export function App() {
  const qc = useQueryClient();
  const [view, setView] = useState<string>(() =>
    typeof window === "undefined" ? "inicio" : parseHash(),
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [token, setToken] = useState<string>(() => localStorage.getItem(TOKEN_KEY) ?? "");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [cookieSeen, setCookieSeen] = useState(() => localStorage.getItem(COOKIE_KEY) === "1");

  const site = useQuery({ queryKey: ["public-site"], queryFn: () => api.getPublicSite({}) });

  const go = useCallback((next: string) => {
    setMenuOpen(false);
    if (SECTIONS.includes(next)) {
      setView("inicio");
      window.location.hash = "/inicio";
      requestAnimationFrame(() => {
        setTimeout(() => {
          scrollToSection(next);
        }, 60);
      });
      return;
    }
    setView(next);
    window.location.hash = `/${next}`;
    scrollTopInstant();
  }, []);

  useEffect(() => {
    const onHash = () => {
      const next = parseHash();
      if (SECTIONS.includes(next)) {
        setView("inicio");
        setTimeout(() => {
          scrollToSection(next);
        }, 60);
      } else {
        setView(next);
        scrollTopInstant();
      }
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const me = useQuery({
    queryKey: ["me", token],
    queryFn: () => api.me({ token }),
    enabled: token.length > 10,
    retry: false,
  });
  useEffect(() => {
    if (me.data) setProfile(me.data.profile);
    if (me.error) {
      localStorage.removeItem(TOKEN_KEY);
      setToken("");
      setProfile(null);
    }
  }, [me.data, me.error]);

  const onSession = (nextToken: string, nextProfile: Profile) => {
    localStorage.setItem(TOKEN_KEY, nextToken);
    setToken(nextToken);
    setProfile(nextProfile);
    void qc.invalidateQueries();
    go(nextProfile.role === "admin" ? "admin" : "cliente");
  };
  const logout = useMutation({
    mutationFn: () => api.logout({ token }),
    onSettled: () => {
      localStorage.removeItem(TOKEN_KEY);
      setToken("");
      setProfile(null);
      void qc.invalidateQueries();
      go("inicio");
    },
  });

  const baseView = view.split(":")[0] ?? "inicio";
  const serviceParam = view.startsWith("solicitar:") ? view.slice("solicitar:".length) : null;
  const instagram = (site.data?.content.instagram || "oscar89_fit").replace(/^@/, "");

  const navLinks: Array<{ label: string; target: string }> = [
    { label: "Inicio", target: "inicio" },
    { label: "Plataforma", target: "plataforma" },
    { label: "Precios", target: "servicios" },
    { label: "Biblioteca", target: "biblioteca" },
    { label: "Herramientas", target: "herramientas" },
    { label: "Metodología", target: "metodologia" },
    { label: "Sobre Oscar", target: "oscar" },
    { label: "Contacto", target: "contacto" },
  ];

  let body: React.ReactNode;
  if (site.isPending) {
    body = <Loading label="Cargando ON TRAINING…" />;
  } else if (site.error || !site.data) {
    body = (
      <section className="mx-auto max-w-2xl px-4 py-16">
        <ErrorBox message={`No se ha podido cargar la web. ${errText(site.error)}`} />
        <button type="button" className="btn-primary mt-5" onClick={() => void site.refetch()}>
          <span>Reintentar</span>
        </button>
      </section>
    );
  } else if (baseView === "inicio") {
    body = <Home site={site.data} go={go} />;
  } else if (baseView === "solicitar") {
    body = <RequestForm site={site.data} go={go} initialServiceId={serviceParam} />;
  } else if (baseView === "acceso") {
    body = profile ? (
      <section className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-black uppercase italic">
          Hola, {profile.fullName.split(" ")[0]}
        </h1>
        <p className="mt-3 text-[var(--dim)]">Ya tienes la sesión iniciada.</p>
        <button type="button" className="btn-primary mt-6"
          onClick={() => go(profile.role === "admin" ? "admin" : "cliente")}>
          <span>{profile.role === "admin" ? "Ir al panel de Oscar" : "Ir a mi área privada"}</span>
        </button>
      </section>
    ) : (
      <AuthScreen needsSetup={site.data.needsSetup} onSession={onSession} go={go} />
    );
  } else if (baseView === "cliente") {
    body = !token ? (
      <AuthScreen needsSetup={site.data.needsSetup} onSession={onSession} go={go} />
    ) : !profile ? (
      <Loading label="Comprobando tu sesión…" />
    ) : profile.role !== "client" ? (
      <section className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-black uppercase italic">Zona de clientes</h1>
        <p className="mt-3 text-[var(--dim)]">
          Estás dentro como administrador. Tu panel está en la sección de administración.
        </p>
        <button type="button" className="btn-primary mt-6" onClick={() => go("admin")}>
          <span>Ir al panel de Oscar</span>
        </button>
      </section>
    ) : (
      <ClientArea token={token} profile={profile} onProfile={setProfile} />
    );
  } else if (baseView === "admin") {
    body = !token ? (
      <AuthScreen needsSetup={site.data.needsSetup} onSession={onSession} go={go} />
    ) : !profile ? (
      <Loading label="Comprobando tu sesión…" />
    ) : profile.role !== "admin" ? (
      <section className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-black uppercase italic">Acceso restringido</h1>
        <p className="mt-3 text-[var(--dim)]">El panel de administración es solo para Oscar.</p>
        <button type="button" className="btn-primary mt-6" onClick={() => go("cliente")}>
          <span>Ir a mi área privada</span>
        </button>
      </section>
    ) : (
      <AdminPanel token={token} site={site.data} />
    );
  } else if (["aviso", "privacidad", "cookies"].includes(baseView)) {
    body = <LegalPage kind={baseView} site={site.data} go={go} />;
  } else {
    body = <NotFound go={go} />;
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="sticky top-0 z-40 border-b border-[rgba(255,212,0,.22)] bg-[rgba(7,7,7,.90)] shadow-[0_12px_36px_rgba(0,0,0,.45)] pt-safe backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
          <button type="button" onClick={() => go("inicio")} aria-label="ON TRAINING, ir al inicio"
            className="shrink-0">
            <img src={logo} alt="ON TRAINING" className="h-10 w-auto drop-shadow-[0_6px_16px_rgba(0,0,0,.6)] sm:h-12" />
          </button>
          <nav className="ml-auto hidden items-center gap-1 lg:flex" aria-label="Navegación principal">
            {navLinks.map((l) => (
              <button key={l.target} type="button" onClick={() => go(l.target)}
                className="rounded-lg px-3 py-2 text-[13px] font-extrabold uppercase tracking-wide text-[#d8dade] transition hover:text-[var(--accent)]">
                {l.label}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 lg:ml-3">
            {profile ? (
              <>
                <button type="button" className="btn-ghost !min-h-11 !px-3.5 !py-2 text-[13px]"
                  onClick={() => go(profile.role === "admin" ? "admin" : "cliente")}>
                  <UserRound className="h-4 w-4 text-[var(--accent)]" aria-hidden />
                  {profile.role === "admin" ? "Panel" : "Mi área"}
                </button>
                <button type="button" aria-label="Cerrar sesión"
                  className="rounded-[10px] border border-[#3a3b41] p-2.5 text-[var(--dim)] hover:text-white"
                  onClick={() => logout.mutate()}>
                  <LogOut className="h-4 w-4" aria-hidden />
                </button>
              </>
            ) : (
              <button type="button" className="btn-ghost !min-h-11 !px-3.5 !py-2 text-[13px]"
                onClick={() => go("acceso")}>
                <UserRound className="h-4 w-4 text-[var(--accent)]" aria-hidden /> Acceso
              </button>
            )}
            <button type="button" className="btn-primary !hidden !min-h-11 !px-4 !py-2 text-[13px] lg:!inline-flex"
              onClick={() => go("solicitar")}>
              <span>Solicitar asesoría</span>
            </button>
            <button type="button" aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={menuOpen}
              className="rounded-[10px] border border-[#3a3b41] p-2.5 lg:hidden"
              onClick={() => setMenuOpen((v) => !v)}>
              {menuOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
            </button>
          </div>
        </div>
        {menuOpen ? (
          <nav className="border-t border-[var(--border)] px-4 py-3 lg:hidden" aria-label="Menú móvil">
            <ul className="space-y-1">
              {navLinks.map((l) => (
                <li key={l.target}>
                  <button type="button" onClick={() => go(l.target)}
                    className="w-full rounded-lg px-3 py-3 text-left font-display text-lg font-black uppercase italic hover:bg-white/5 hover:text-[var(--accent)]">
                    {l.label}
                  </button>
                </li>
              ))}
              <li className="pt-2">
                <button type="button" className="btn-primary w-full" onClick={() => go("solicitar")}>
                  <span>Solicitar asesoría</span>
                </button>
              </li>
            </ul>
          </nav>
        ) : null}
      </header>

      <main>{body}</main>

      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 pb-safe sm:grid-cols-3">
          <div>
            <img src={logo} alt="ON TRAINING" className="w-44" />
            <p className="mt-3 text-[12px] font-black uppercase tracking-[0.24em] text-[var(--metal)]">
              Entrenamiento · Nutrición · Resultados
            </p>
          </div>
          <nav aria-label="Enlaces del pie">
            <p className="mb-3 text-[13px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">Explora</p>
            <ul className="space-y-2 text-sm">
              {navLinks.map((l) => (
                <li key={l.target}>
                  <button type="button" className="py-1 font-semibold text-[#d8dade] hover:text-[var(--accent)]"
                    onClick={() => go(l.target)}>
                    {l.label}
                  </button>
                </li>
              ))}
              <li>
                <button type="button" className="py-1 font-semibold text-[#d8dade] hover:text-[var(--accent)]"
                  onClick={() => go("acceso")}>
                  Área privada
                </button>
              </li>
            </ul>
          </nav>
          <div>
            <p className="mb-3 text-[13px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">Legal y contacto</p>
            <ul className="space-y-2 text-sm">
              <li><button type="button" className="py-1 font-semibold text-[#d8dade] hover:text-[var(--accent)]" onClick={() => go("aviso")}>Aviso legal</button></li>
              <li><button type="button" className="py-1 font-semibold text-[#d8dade] hover:text-[var(--accent)]" onClick={() => go("privacidad")}>Política de privacidad</button></li>
              <li><button type="button" className="py-1 font-semibold text-[#d8dade] hover:text-[var(--accent)]" onClick={() => go("cookies")}>Política de cookies</button></li>
              <li>
                <a href={`https://www.instagram.com/${instagram}/`} target="_blank" rel="noreferrer"
                  className="inline-flex items-center gap-1.5 py-1 font-semibold text-[#d8dade] hover:text-[var(--accent)]">
                  <Instagram className="h-4 w-4 text-[var(--accent)]" aria-hidden /> @{instagram}
                </a>
              </li>
            </ul>
          </div>
        </div>
        <p className="border-t border-[var(--border)] px-4 py-4 pb-safe text-center text-xs text-[var(--dim)]">
          © {new Date().getFullYear()} ON TRAINING · Oscar. Entrenamiento y nutrición online.
        </p>
      </footer>

      {cookieSeen && baseView === "inicio" ? (
        <div className="fixed inset-x-3 bottom-3 z-40 pb-safe lg:hidden">
          <div className="flex items-center gap-3 rounded-[12px] border border-[rgba(255,212,0,.5)] bg-[rgba(10,10,11,.95)] px-4 py-2.5 shadow-[0_18px_40px_rgba(0,0,0,.55)] backdrop-blur">
            <p className="min-w-0 flex-1 text-[13px] font-bold leading-tight">
              Asesoría 1:1 <span className="text-[var(--accent)]">desde 70 €/mes</span>
            </p>
            <button type="button" className="btn-primary shrink-0 !min-h-11 !px-4 !py-2 text-[13px]"
              onClick={() => go("solicitar")}>
              <span>Solicitar</span>
            </button>
          </div>
        </div>
      ) : null}
      {!cookieSeen ? (
        <div className="fixed inset-x-3 bottom-3 z-50 pb-safe sm:left-auto sm:right-5 sm:max-w-md">
          <div
            className="flex items-center gap-3 rounded-[12px] border border-[var(--border)] bg-[rgba(13,13,15,.96)] px-3.5 py-2.5 shadow-[0_18px_40px_rgba(0,0,0,.55)] backdrop-blur"
            role="dialog" aria-label="Aviso de cookies"
          >
            <p className="min-w-0 flex-1 text-[12px] leading-snug text-[#d8dade]">
              Solo almacenamiento técnico, sin publicidad ni analítica.{" "}
              <button type="button" className="font-bold text-[var(--accent)] underline"
                onClick={() => go("cookies")}>
                Política de cookies
              </button>
            </p>
            <button type="button" className="btn-primary shrink-0 !min-h-11 !px-4 !py-2 text-[13px]"
              onClick={() => {
                localStorage.setItem(COOKIE_KEY, "1");
                setCookieSeen(true);
              }}>
              <span>Entendido</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
