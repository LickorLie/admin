"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import supabase from "../utils/supabase";

const GROUPS = [
  [null, [["/dashboard", "Overzicht"]]],
  ["Te beoordelen", [["/dashboard/aanvragen", "Aangeleverde feesten", "aanvragen"], ["/dashboard/submissions", "Kaarten van spelers", "cards"], ["/dashboard/rapporten", "Gemelde kaarten", "reports"]]],
  ["Agenda", [["/dashboard/events", "Feesten"], ["/dashboard/places", "Clubs & plekken"]]],
  ["Spel", [["/dashboard/beoordelen", "Kaarten beoordelen"], ["/dashboard/kaarten", "Spelkaarten"], ["/dashboard/polls", "Vraag van de week"]]],
  ["Inhoud en inkomsten", [["/dashboard/posts", "Blog"], ["/dashboard/sponsors", "Deals & advertenties"], ["/dashboard/partners", "Partners"]]],
  ["Contact", [["/dashboard/contact", "Berichten"]]],
];
const TITLES = Object.fromEntries(GROUPS.flatMap(([, l]) => l.map(([h, t]) => [h, t])));

/* Laat het menu de rode aantallen opnieuw tellen */
export const recount = () => window.dispatchEvent(new Event("recount"));
export async function openCounts() {
  const n = (t) => supabase.from(t).select("id", { count: "exact", head: true }).eq("status", "pending");
  const [subs, feeds, cards, reports] = await Promise.all([n("submissions"), n("agenda_feeds"), n("card_submissions"), n("card_reports")]);
  if (subs.error || feeds.error || cards.error || reports.error) throw new Error("tellen");
  return { subs: subs.count || 0, feeds: feeds.count || 0, aanvragen: (subs.count || 0) + (feeds.count || 0), cards: cards.count || 0, reports: reports.count || 0 };
}
const logout = async () => { await supabase.auth.signOut(); window.location.href = "/"; };

function Menu({ path, counts, onPick }) {
  return (
    <nav aria-label="Menu" className="flex flex-col gap-4">
      {GROUPS.map(([title, links]) => (
        <div key={title || "start"}>
          {title && <div className="text-xs font-semibold opacity-60 px-3 mb-1">{title}</div>}
          <ul className="menu w-full p-0 text-base">
            {links.map(([href, label, key]) => (
              <li key={href}>
                <Link href={href} onClick={onPick} aria-current={path === href ? "page" : undefined} className={`min-h-11 flex items-center justify-between ${path === href ? "menu-active" : ""}`}>
                  {label}{counts[key] > 0 && <span className="badge badge-primary badge-sm">{counts[key]}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <button className="btn btn-ghost justify-start px-3" onClick={logout}>Uitloggen</button>
    </nav>
  );
}
const Logo = () => <Link href="/dashboard" className="font-serif text-2xl font-semibold px-3">Lick <i className="text-primary">or</i> Lie</Link>;

export default function Shell({ children }) {
  const path = usePathname();
  const [access, setAccess] = useState("wait"); // wait | ok | no | error
  const [counts, setCounts] = useState({});
  const [open, setOpen] = useState(false);

  const check = useCallback(async () => {
    setAccess("wait");
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { window.location.href = "/"; return; }
    const { data, error } = await supabase.rpc("is_admin");
    setAccess(error ? "error" : data ? "ok" : "no");
  }, []);
  useEffect(() => { check(); }, [check]);

  useEffect(() => {
    if (access !== "ok") return;
    const run = () => openCounts().then(setCounts).catch(() => {});
    run();
    window.addEventListener("recount", run);
    return () => window.removeEventListener("recount", run);
  }, [access, path]);
  useEffect(() => {
    if (!open) return;
    const esc = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  if (access !== "ok") return (
    <div className="min-h-screen bg-base-200 grid place-items-center p-6 text-center">
      {access === "wait" ? <span className="loading loading-spinner loading-lg text-primary" aria-label="Laden" /> : (
        <div role="alert" className="max-w-sm grid gap-4">
          <p>{access === "no" ? "Dit account heeft geen toegang tot het beheer." : "Er is geen verbinding. Controleer je internet en probeer het opnieuw."}</p>
          {access === "error" && <button className="btn btn-primary" onClick={check}>Opnieuw proberen</button>}
          <button className="btn" onClick={logout}>Naar inloggen</button>
        </div>
      )}
    </div>
  );

  const todo = (counts.aanvragen || 0) + (counts.cards || 0) + (counts.reports || 0);
  return (
    <div className="min-h-screen bg-base-200 md:flex">
      <aside className="w-64 shrink-0 bg-base-100 border-r border-base-300 p-3 py-5 hidden md:flex flex-col gap-5 sticky top-0 h-screen overflow-y-auto"><Logo /><Menu path={path} counts={counts} /></aside>
      <header className="md:hidden sticky top-0 z-30 bg-base-100 border-b border-base-300">
        <div className="flex items-center justify-between h-14 px-3">
          <span className="font-semibold text-lg truncate">{TITLES[path] || "Beheer"}</span>
          <button className="btn btn-ghost" aria-expanded={open} aria-controls="mobiel-menu" onClick={() => setOpen(!open)}>{open ? "Sluiten" : "Menu"}{!open && todo > 0 && <span className="badge badge-primary badge-sm">{todo}</span>}</button>
        </div>
        {open && <div id="mobiel-menu" className="absolute inset-x-0 top-14 h-[calc(100dvh-3.5rem)] overflow-y-auto bg-base-100 p-3 pb-10"><Menu path={path} counts={counts} onPick={() => setOpen(false)} /></div>}
      </header>
      <main className="flex-1 min-w-0 p-4 md:p-8 pb-24"><div className="max-w-5xl mx-auto"><Suspense>{children}</Suspense></div></main>
    </div>
  );
}
export const Title = ({ children, intro, action }) => (
  <div className="mb-5">
    <div className="flex flex-wrap justify-between items-center gap-3"><h1 className="sr-only md:not-sr-only font-serif md:text-4xl font-medium">{children}</h1>{action}</div>
    {intro && <p className="opacity-70 mt-1 max-w-2xl">{intro}</p>}
  </div>
);
