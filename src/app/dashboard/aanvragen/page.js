"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import supabase from "../../utils/supabase";
import { Title, recount } from "../../components/Shell";
import Place, { F, input } from "../../components/Place";
import { SPICE } from "../../utils/labels";

const TABS = [["pending", "Te beoordelen"], ["feeds", "Agendalinks"], ["organisers", "Organisatoren"], ["approved", "Goedgekeurd"], ["rejected", "Afgewezen"]];
const KIND = { party: "Feest", club: "Club", spa: "Spa & wellness", cruise: "Cruise", other: "Anders" };
const UNIT = { w: ["week", "weken"], m: ["maand", "maanden"], y: ["jaar", "jaar"] };
const repeatText = (r) => r === "once" ? "Eenmalig" : r === "dates" ? "Losse datums" : r.slice(0, -1) === "1" ? `Elke ${UNIT[r.slice(-1)][0]}`.replace("Elke jaar", "Elk jaar") : `Elke ${r.slice(0, -1)} ${UNIT[r.slice(-1)][1]}`;
const REPEATS = ["once", "1w", "2w", "1m", "2m", "3m", "6m", "1y"];
const ERROR = {
  admin: "Je bent niet ingelogd als beheerder. Log opnieuw in.", city: "Vul de stad en het land in.", date: "Vul een datum vanaf vandaag in.", ends: "De laatste dag moet na de eerste dag liggen.",
  other: "Vul in wat het is.", title: "Vul een naam in.", url: "De link klopt niet.", done: "Deze is al behandeld.", server: "Er ging iets mis. Er is niets geplaatst. Probeer het opnieuw.",
};
const day = (d) => (d ? new Date(`${d.slice(0, 10)}T12:00`).toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "geen datum");

async function call(action, body) {
  const { data } = await supabase.auth.getSession();
  const r = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/organiser`, {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` }, body: JSON.stringify({ action, ...body }),
  }).catch(() => null);
  const d = (await r?.json().catch(() => null)) || { error: "server" };
  if (d.error) throw new Error(ERROR[d.error] || ERROR.server);
  return d;
}


const Contact = ({ r }) => {
  const list = [r.contact_name, r.contact_email && <a key="m" className="link" href={`mailto:${r.contact_email}`}>{r.contact_email}</a>, r.contact_phone && <a key="t" className="link" href={`tel:${r.contact_phone}`}>{r.contact_phone}</a>].filter(Boolean);
  return <p className="text-sm break-words"><b>Contact:</b> {list.length ? list.map((x, i) => <span key={i}>{i > 0 && " · "}{x}</span>) : <span className="opacity-60">niet ingevuld</span>}</p>;
};

function Request({ row, same, onDone, start }) {
  const [open, setOpen] = useState(start);
  const [v, setV] = useState({ ...row, date: row.local_start?.slice(0, 10) || "", time: row.local_start?.slice(11, 16).replace("00:00", "") || "", ends_on: row.ends_on || "" });
  const [reject, setReject] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (p) => setV((o) => ({ ...o, ...p }));
  const dated = v.kind !== "club" && v.kind !== "spa";
  const run = async (action, body, text) => {
    setBusy(true); setError("");
    try { const d = await call(action, body); onDone(text(d)); } catch (e) { setError(e.message); setBusy(false); }
  };
  const twins = dated ? same.filter((e) => e.id !== row.change_of && e.starts_at.slice(0, 10) === v.date && (!v.city || e.city === v.city)) : [];
  return (
    <div className="card bg-base-100 border border-base-300 p-4 gap-3">
      <div className="flex flex-wrap gap-2 items-center">
        <span className="badge badge-primary">{row.change_of ? "Wijziging" : v.kind === "other" ? v.kind_other || "Anders" : KIND[v.kind]}</span>
        <span className="badge">{row.role === "organiser" ? "Organisator" : "Tip van gebruiker"}</span>
        <span className="text-xs opacity-60">{new Date(row.created_at).toLocaleString("nl-NL", { dateStyle: "medium", timeStyle: "short" })}</span>
      </div>
      {!open && <div className="flex flex-wrap items-center gap-3"><div className="flex-1 min-w-[180px]"><b>{row.title || row.url}</b><p className="text-sm opacity-70">{[row.local_start && day(row.local_start), row.city].filter(Boolean).join(" · ")}</p></div><button className="btn btn-primary" onClick={() => setOpen(true)}>Bekijken</button></div>}
      {open && <>
      <Contact r={row} />
      {twins.length > 0 && <div className="alert alert-warning text-sm block"><b>Staat dit feest er al?</b> Op dezelfde dag{v.city ? ` in ${v.city}` : ""}: {twins.slice(0, 5).map((t) => t.title).join(", ")}</div>}
      <div className="grid md:grid-cols-2 gap-3">
        {!row.change_of && <F label="Soort"><select className="select select-bordered w-full" value={v.kind} onChange={(e) => set({ kind: e.target.value })}>{Object.entries(KIND).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></F>}
        {v.kind === "other" && <F label="Wat is het? *"><input className={input} maxLength={40} value={v.kind_other || ""} onChange={(e) => set({ kind_other: e.target.value })} /></F>}
        <F label="Naam *"><input className={input} value={v.title || ""} onChange={(e) => set({ title: e.target.value })} /></F>
        <F label={<>Link {/^https?:/.test(v.url || "") && <a className="link font-normal" href={v.url} target="_blank" rel="noopener noreferrer nofollow">bekijken</a>}</>}><input className={input} value={v.url || ""} onChange={(e) => set({ url: e.target.value })} /></F>
        {dated && <div className="grid grid-cols-2 gap-2">
          <F label={v.kind === "cruise" ? "Eerste dag *" : v.kind === "other" ? "Datum (leeg = plek)" : "Datum *"}><input type="date" className={input} value={v.date} onChange={(e) => set({ date: e.target.value })} /></F>
          {v.kind === "cruise" ? <F label="Laatste dag *"><input type="date" className={input} value={v.ends_on} onChange={(e) => set({ ends_on: e.target.value })} /></F> : <F label="Begint om"><input type="time" className={input} value={v.time} onChange={(e) => set({ time: e.target.value })} /></F>}
        </div>}
        {dated && v.kind !== "cruise" && !row.change_of && <F label="Hoe vaak?"><select className="select select-bordered w-full" value={v.repeats} onChange={(e) => set({ repeats: e.target.value })}>{[...new Set([...REPEATS, row.repeats])].map((k) => <option key={k} value={k}>{repeatText(k)}</option>)}</select></F>}
        <Place v={v} set={set} />
        {v.repeats === "dates" && v.dates?.length > 0 && <div className="md:col-span-2"><span className="text-sm font-medium block mb-1">Ook op deze datums</span><ul>{v.dates.map((d, i) => <li key={i} className="flex items-center gap-2 border-b border-base-300 py-1 text-sm"><span className="flex-1">{day(d.local)}{!d.local.endsWith("00:00") && `, ${d.local.slice(11, 16)}`} · {[d.venue, d.city, d.country].filter(Boolean).join(", ")}</span><button type="button" className="btn btn-xs" onClick={() => set({ dates: v.dates.filter((_, n) => n !== i) })}>Weghalen</button></li>)}</ul></div>}
        {dated && <F label={v.kind === "cruise" ? "Schip" : "Locatie"}><input className={input} value={v.venue || ""} onChange={(e) => set({ venue: e.target.value })} /></F>}
        {dated && <F label="Sfeer"><select className="select select-bordered w-full" value={v.spice_level || ""} onChange={(e) => set({ spice_level: +e.target.value || null })}>{SPICE.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></F>}
        <F label="Omschrijving (zichtbaar voor iedereen)" wide><textarea rows={2} className="textarea textarea-bordered w-full" value={v.description || ""} onChange={(e) => set({ description: e.target.value })} /></F>
      </div>
      {error && <div role="alert" className="alert alert-error">{error}</div>}
      {reject !== null ? (
        <div className="grid gap-2">
          <F label={row.contact_email ? "Uitleg (gaat per mail naar de inzender; leeg = geen mail)" : "Notitie voor jezelf (er is geen mailadres)"}><textarea autoFocus rows={2} className="textarea textarea-bordered w-full" placeholder="Bijv. The date is missing. Please send it again." value={reject} onChange={(e) => setReject(e.target.value)} /></F>
          <div className="flex gap-2 justify-end"><button className="btn" onClick={() => setReject(null)}>Terug</button><button className="btn btn-error" disabled={busy} onClick={() => run("admin_reject", { id: row.id, reply: reject }, (d) => `Afgewezen${d.mailed ? ", mail verstuurd" : ""}.`)}>Afwijzen</button></div>
        </div>
      ) : (
        <div className="flex gap-2 justify-end">
          <button className="btn btn-ghost text-error" disabled={busy} onClick={() => setReject("")}>Afwijzen…</button>
          <button className="btn btn-primary" disabled={busy} onClick={() => run("admin_approve", { id: row.id, patch: v }, (d) => (row.change_of ? "Wijziging staat online." : !v.date || !dated ? "Staat bij Clubs & plekken." : `Staat in de agenda${d.added > 1 ? ` met ${d.added} datums` : ""}.`) + (d.mailed ? " Mail verstuurd." : ""))}>{busy ? "Bezig…" : row.change_of ? "Wijziging goedkeuren" : "Goedkeuren en plaatsen"}</button>
        </div>
      )}
      </>}
    </div>
  );
}

function Feed({ row, onDone }) {
  const [v, setV] = useState(row);
  const [test, setTest] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (p) => setV((o) => ({ ...o, ...p }));
  const run = async (f) => { setBusy(true); setError(""); try { await f(); } catch (e) { setError(e.message); } setBusy(false); };
  return (
    <div className="card bg-base-100 border border-base-300 p-4 gap-3">
      <div className="flex flex-wrap gap-2 items-center"><span className={`badge ${row.status === "pending" ? "badge-warning" : "badge-success"}`}>{row.status === "pending" ? "Wacht op jou" : "Actief"}</span><a className="link break-all" href={row.url} target="_blank" rel="noopener noreferrer nofollow">{row.url}</a></div>
      <Contact r={row} />
      {row.last_run && <p className="text-sm">Laatst opgehaald: {new Date(row.last_run).toLocaleString("nl-NL", { dateStyle: "medium", timeStyle: "short" })} · {row.last_problem ? <b className="text-error">{row.last_problem}</b> : `${row.last_count} feesten`}</p>}
      <div className="grid md:grid-cols-2 gap-3">
        <F label="Naam van de club"><input className={input} value={v.venue || ""} onChange={(e) => set({ venue: e.target.value })} /></F>
        <F label="Sfeer van deze feesten"><select className="select select-bordered w-full" value={v.spice_level || ""} onChange={(e) => set({ spice_level: +e.target.value || null })}>{SPICE.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></F>
        <label className="flex items-center gap-2 md:col-span-2"><input type="checkbox" className="toggle toggle-primary" checked={!!v.multi} onChange={(e) => set({ multi: e.target.checked })} /> Feesten in verschillende steden (stad komt uit de agenda)</label>
        {!v.multi && <Place v={v} set={set} />}
      </div>
      {test && <div className="alert block text-sm"><b>{test.count} feesten gevonden{v.multi && test.noPlace > 0 && `, ${test.noPlace} zonder stad`}</b><ul>{test.first.map((x, i) => <li key={i}>{day(x.local)}: {x.title}{v.multi && ` (${x.place || "geen stad"})`}</li>)}</ul></div>}
      {error && <div role="alert" className="alert alert-error">{error}</div>}
      <div className="flex flex-wrap gap-2 justify-end">
        <button className="btn btn-ghost text-error" disabled={busy} onClick={() => window.confirm(row.status === "pending" ? "Deze link afwijzen?" : "Deze link stoppen? Feesten die online staan blijven staan.") && run(async () => { await call("admin_reject", { id: row.id, feed: true }); onDone(row.status === "pending" ? "Link afgewezen." : "Link gestopt."); })}>{row.status === "pending" ? "Afwijzen" : "Stoppen"}</button>
        <button className="btn" disabled={busy} onClick={() => run(async () => { setTest(null); try { setTest(await call("check_feed", { url: row.url, tz: v.tz })); } catch { throw new Error("Geen feesten te lezen op deze pagina."); } })}>Test de link</button>
        <button className="btn btn-primary" disabled={busy} onClick={() => run(async () => { const d = await call("admin_feed", { id: row.id, patch: v }); onDone(d.problem || `Opgehaald: ${d.new} nieuw, ${d.changed} gewijzigd, ${d.gone} weg${d.double ? `, ${d.double} stond(en) er al` : ""}${d.lost ? `, ${d.lost} zonder stad overgeslagen` : ""}.`); })}>{busy ? "Bezig…" : row.status === "pending" ? "Goedkeuren en ophalen" : "Opslaan en nu ophalen"}</button>
      </div>
    </div>
  );
}

export default function Requests() {
  const wanted = useSearchParams().get("tab");
  const [tab, setTab] = useState(TABS.some(([k]) => k === wanted) ? wanted : "pending");
  const [rows, setRows] = useState(null);
  const [same, setSame] = useState([]);
  const [count, setCount] = useState({});
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const load = async (t = tab) => {
    const table = t === "feeds" ? "agenda_feeds" : t === "organisers" ? "organisers" : "submissions";
    let q = supabase.from(table).select("*");
    q = t === "feeds" ? q.neq("status", "rejected").order("status", { ascending: false }) : t === "organisers" ? q : q.eq("status", t);
    const [{ data, error: e1 }, subs, feeds] = await Promise.all([
      q.order("created_at", { ascending: t === "pending" }).limit(200),
      supabase.from("submissions").select("id", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("agenda_feeds").select("id", { count: "exact", head: true }).eq("status", "pending"),
    ]);
    setError(e1 ? "Laden is niet gelukt. Log opnieuw in of ververs de pagina." : "");
    const days = [...new Set((data || []).map((r) => r.local_start?.slice(0, 10)).filter(Boolean))].sort();
    if (t === "pending" && days.length) {
      const { data: ev } = await supabase.from("events").select("id,title,starts_at,city").eq("active", true).gte("starts_at", days[0]).lte("starts_at", `${days.at(-1)}T23:59:59Z`).limit(1000);
      setSame(ev || []);
    }
    setCount({ pending: subs.count, feeds: feeds.count });
    setRows(data || []);
  };
  useEffect(() => { setRows(null); load(tab); /* eslint-disable-next-line */ }, [tab]);
  const done = (text) => { setNote(text); load(); recount(); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const trust = async (o) => { const { error: e } = await supabase.from("organisers").update({ trusted: !o.trusted }).eq("id", o.id); if (e) setError("Opslaan is niet gelukt."); load(); };

  return (
    <>
        <Title intro="Feesten, clubs en cruises van organisatoren en gebruikers. Alleen vertrouwde organisatoren plaatsen direct; de rest komt online na jouw goedkeuring.">Aangeleverde feesten</Title>
        <div role="tablist" className="tabs tabs-box mb-4 w-fit max-w-full">
          {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={`tab ${tab === k ? "tab-active" : ""}`} onClick={() => { setNote(""); setTab(k); }}>{l}{count[k] > 0 && <span className="badge badge-primary badge-sm ml-2">{count[k]}</span>}</button>)}
        </div>
        {note && <div role="status" className="alert alert-success mb-4">{note}</div>}
        {error && <div role="alert" className="alert alert-error mb-4">{error}</div>}
        {tab === "organisers" && <p className="opacity-70 mb-4 max-w-2xl">Vertrouw je een organisator? Dan komen nieuwe feesten en wijzigingen vanuit hun account direct online.</p>}
        {!rows ? <p className="opacity-60 py-8">Laden…</p> : (
          <div className="grid gap-4 max-w-4xl">
            {rows.map((r) => tab === "pending" ? <Request key={r.id} start={rows.length === 1} row={r} same={same} onDone={done} />
              : tab === "feeds" ? <Feed key={r.id + r.status + r.last_run} row={r} onDone={done} />
              : tab === "organisers" ? (
                <div key={r.id} className="card bg-base-100 border border-base-300 p-4 flex-row flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-[200px]"><Contact r={{ contact_name: r.name, contact_email: r.email, contact_phone: r.phone }} /><p className="text-sm opacity-60">{r.last_login ? `Laatst ingelogd: ${day(r.last_login)}` : "Nog niet ingelogd"}</p></div>
                  <label className="flex items-center gap-2"><input type="checkbox" className="toggle toggle-primary" checked={r.trusted} onChange={() => trust(r)} /> Vertrouwd</label>
                </div>
              ) : (
                <div key={r.id} className="card bg-base-100 border border-base-300 p-4 gap-1">
                  <p><span className="badge badge-sm mr-2">{KIND[r.kind]}</span><b>{r.title || r.url}</b> <span className="text-sm opacity-60">{r.kind !== "club" && day(r.local_start)} {r.city}</span></p>
                  <Contact r={r} />{r.reply && <p className="text-sm"><b>Uitleg:</b> {r.reply}</p>}
                </div>
              ))}
            {!rows.length && <p className="opacity-60 py-8 text-center">{tab === "pending" ? "Je bent helemaal bij." : "Hier staat nog niets."}</p>}
          </div>
        )}
    </>
  );
}
