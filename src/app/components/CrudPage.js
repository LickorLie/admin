"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import supabase, { fetchAll } from "../utils/supabase";
import { Title } from "./Shell";
import Place from "./Place";
import { toLocal, toUtc, zoneOf } from "../utils/labels";

/*
  Algemene beheerpagina: lijst met zoeken en filters, en een venster om toe te voegen of te bewerken.
  fields:  [{ name, label, type: 'text'|'textarea'|'url'|'datetime'|'date'|'checkbox'|'select'|'number'|'list'|'place', options?, required?, help?, more?, venueTime? }]
           more = onder "Meer opties"; venueTime = tijd van de plek zelf
  filters: [{ name, label, options, start?, test?(rij, keuze) }]
*/
const STEP = 40;
const PLACE = ["city", "country", "region", "lat", "lng"];
const NAMES = { "23505": "Dit bestaat al.", "42501": "Je hebt geen rechten. Log opnieuw in." };
const say = (e) => NAMES[e?.code] || "Dat is niet gelukt. Controleer je internet en probeer het opnieuw.";
const tzOf = (f, row) => (f.venueTime ? zoneOf(row) : Intl.DateTimeFormat().resolvedOptions().timeZone);

function toForm(fields, row) {
  const out = { id: row.id };
  for (const f of fields) {
    const v = row[f.name];
    if (f.type === "place") PLACE.forEach((k) => { out[k] = row[k] ?? null; });
    else if (f.type === "datetime") out[f.name] = v ? toLocal(v, tzOf(f, row)) : "";
    else if (f.type === "list") out[f.name] = Array.isArray(v) ? v.join("\n") : "";
    else if (f.type === "checkbox") out[f.name] = !!v;
    else out[f.name] = v ?? "";
  }
  return out;
}
function fromForm(fields, form) {
  const out = {};
  for (const f of fields) {
    const v = form[f.name];
    if (f.type === "place") PLACE.forEach((k) => { out[k] = form[k] === "" ? null : form[k] ?? null; });
    else if (f.type === "datetime") out[f.name] = v ? toUtc(v, tzOf(f, form)) : null;
    else if (f.type === "number") out[f.name] = v === "" ? null : Number(v);
    else if (f.type === "list") { const l = String(v).split("\n").map((s) => s.trim()).filter(Boolean); out[f.name] = l.length || !f.nullable ? l : null; }
    else if (f.type === "checkbox") out[f.name] = !!v;
    else { const t = typeof v === "string" ? v.trim() : v; out[f.name] = t === "" ? null : f.int ? Number(t) : t; }
  }
  return out;
}

function Field({ field: f, value, onChange }) {
  const common = { name: f.name, required: f.required, value: value ?? "", onChange: (e) => onChange(e.target.value) };
  if (f.type === "checkbox") return (
    <label className={`flex items-center gap-3 min-h-11 ${f.wide ? "md:col-span-2" : ""}`}>
      <input type="checkbox" name={f.name} className="toggle toggle-primary" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
      <span><span className="font-medium text-sm">{f.label}</span>{f.help && <span className="text-sm opacity-70 block">{f.help}</span>}</span>
    </label>
  );
  let el;
  if (f.type === "textarea" || f.type === "list") el = <textarea {...common} rows={f.rows || 4} className="textarea textarea-bordered w-full" />;
  else if (f.type === "select") el = (
    <select {...common} className="select select-bordered w-full">
      {!f.options.some(([k]) => k === String(value ?? "")) && <option value={value ?? ""}>{value || "Kies…"}</option>}
      {f.options.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
    </select>
  );
  else el = <input {...common} type={{ datetime: "datetime-local", number: "number", url: "url", date: "date" }[f.type] || "text"} placeholder={f.type === "url" ? "https://" : f.placeholder} className="input input-bordered w-full" />;
  return (
    <label className={`block min-w-0 ${f.wide ? "md:col-span-2" : ""}`}>
      <span className="text-sm font-medium block mb-1">{f.label}{f.required && " *"}</span>{el}
      {f.help && <span className="text-sm opacity-70 mt-1 block">{f.help}</span>}
    </label>
  );
}

function Editor({ row, fields, noun, check, onSave, onDelete, onCopy, onClose }) {
  const box = useRef(null);
  const [form, setForm] = useState(() => toForm(fields, row));
  const [start] = useState(() => JSON.stringify(form));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [warned, setWarned] = useState(false);
  const dirty = JSON.stringify(form) !== start;
  const set = (p) => setForm((o) => ({ ...o, ...p }));
  useEffect(() => { box.current.showModal(); }, []);
  useEffect(() => {
    if (!dirty) return;
    const stop = (e) => e.preventDefault();
    window.addEventListener("beforeunload", stop);
    return () => window.removeEventListener("beforeunload", stop);
  }, [dirty]);
  const close = () => { if (!busy && (!dirty || window.confirm("Je wijzigingen zijn nog niet opgeslagen. Toch sluiten?"))) onClose(); };
  const save = async (e) => {
    e.preventDefault();
    const problem = check?.(form);
    if (problem) { setError(problem); return; }
    if (fields.some((f) => f.type === "place") && form.city && form.lat == null && !warned) {
      setWarned(true);
      setError("De stad is nog niet opgezocht. Klik op Zoek en kies de stad, of klik nog een keer op Opslaan om het zo te laten.");
      return;
    }
    setBusy(true); setError("");
    const problem2 = await onSave(form);
    if (problem2) { setError(problem2); setBusy(false); }
  };
  const draw = (f) => f.type === "place" ? <Place key={f.name} v={form} set={({ tz, ...p }) => set(p)} need={false} /> : <Field key={f.name} field={f} value={form[f.name]} onChange={(v) => set({ [f.name]: v })} />;
  const more = fields.filter((f) => f.more);
  return (
    <dialog ref={box} className="modal modal-bottom md:modal-middle" aria-labelledby="venster-titel" onCancel={(e) => { e.preventDefault(); close(); }}>
      <form onSubmit={save} className="modal-box md:max-w-3xl p-0 flex flex-col max-h-[92dvh]">
        <div className="flex items-center justify-between px-5 py-3 border-b border-base-300">
          <h2 id="venster-titel" className="font-serif text-2xl">{row.id ? `${noun} bewerken` : `${noun} toevoegen`}</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={close}>Sluiten</button>
        </div>
        <div className="overflow-y-auto p-5 flex-1">
          <div className="grid md:grid-cols-2 gap-4">{fields.filter((f) => !f.more).map(draw)}</div>
          {more.length > 0 && <details className="mt-5 border-t border-base-300 pt-3"><summary className="cursor-pointer font-medium py-2">Meer opties</summary><div className="grid md:grid-cols-2 gap-4 pt-2">{more.map(draw)}</div></details>}
          {row.id && <div className="flex flex-wrap gap-2 mt-6 border-t border-base-300 pt-4">
            {onCopy && <button type="button" className="btn btn-sm" disabled={busy || dirty} onClick={onCopy}>Kopie maken</button>}
            <button type="button" className="btn btn-sm btn-ghost text-error" disabled={busy} onClick={async () => { setBusy(true); const p = await onDelete(); if (p) setError(p); setBusy(false); }}>Verwijderen</button>
          </div>}
        </div>
        <div className="px-5 py-3 border-t border-base-300">
          {error && <div role="alert" className="alert alert-error mb-3">{error}</div>}
          <div className="flex gap-2 justify-end"><button className="btn" type="button" onClick={close}>Annuleren</button><button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Bezig…" : "Opslaan"}</button></div>
        </div>
      </form>
    </dialog>
  );
}

export default function CrudPage({ table, title, noun, intro, fields, order = ["created_at", false], summary, defaults = {}, beforeSave, check, filters = [], notice, copy }) {
  const [rows, setRows] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [search, setSearch] = useState("");
  const [pick, setPick] = useState(() => Object.fromEntries(filters.map((f) => [f.name, f.start || ""])));
  const [shown, setShown] = useState(STEP);
  const router = useRouter();
  const params = useSearchParams();

  const load = async () => {
    try { setRows(await fetchAll(table, order)); setError(""); } catch { setError("Laden is niet gelukt. Controleer je internet en probeer het opnieuw."); }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);
  /* Vanaf het overzicht: ?nieuw=1 opent een leeg venster, ?open=id een bestaande */
  useEffect(() => {
    const id = params.get("open");
    if (params.get("nieuw")) setEditing({ ...defaults });
    else if (id && rows) { const r = rows.find((x) => String(x.id) === id); if (r) setEditing(r); }
    else return;
    router.replace(window.location.pathname);
    // eslint-disable-next-line
  }, [params, rows]);
  useEffect(() => { if (!note) return; const t = setTimeout(() => setNote(""), 4000); return () => clearTimeout(t); }, [note]);

  const save = async (form) => {
    const values = fromForm(fields, form);
    const final = beforeSave ? beforeSave(values, editing) : values;
    const q = editing.id ? supabase.from(table).update(final).eq("id", editing.id) : supabase.from(table).insert([final]);
    const { data, error: e } = await q.select("id");
    if (e || !data?.length) return say(e);
    setEditing(null); setNote("Opgeslagen."); load();
  };
  const remove = async () => {
    if (!window.confirm("Weet je zeker dat je dit wilt verwijderen? Dit kan niet ongedaan worden gemaakt.")) return;
    const { data, error: e } = await supabase.from(table).delete().eq("id", editing.id).select("id");
    if (e || !data?.length) return say(e);
    setEditing(null); setNote("Verwijderd."); load();
  };
  const toggle = async (row) => {
    const put = (active) => setRows((l) => l.map((r) => (r.id === row.id ? { ...r, active } : r)));
    put(!row.active);
    const { data, error: e } = await supabase.from(table).update({ active: !row.active }).eq("id", row.id).select("id");
    if (e || !data?.length) { put(row.active); setError(say(e)); } else { setError(""); setNote(row.active ? "Verborgen in de app." : "Zichtbaar in de app."); }
  };

  const found = useMemo(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    return (rows || []).filter((r) => {
      for (const f of filters) { const v = pick[f.name]; if (v && !(f.test ? f.test(r, v) : String(r[f.name] ?? "") === v)) return false; }
      if (!words.length) return true;
      const text = Object.values(r).filter((x) => x != null).map((x) => (typeof x === "object" ? JSON.stringify(x) : x)).join(" ").toLowerCase();
      return words.every((w) => text.includes(w));
    });
    // eslint-disable-next-line
  }, [rows, search, pick]);
  const filtered = search || filters.some((f) => pick[f.name] !== (f.start || ""));
  const reset = () => { setSearch(""); setPick(Object.fromEntries(filters.map((f) => [f.name, f.start || ""]))); setShown(STEP); };

  return (
    <>
      <Title intro={intro} action={<button className="btn btn-primary" onClick={() => setEditing({ ...defaults })}>{noun} toevoegen</button>}>{title}</Title>
      {rows && notice?.(rows)}
      <div className="flex flex-wrap gap-2 mb-3">
        <input type="search" aria-label="Zoeken" className="input input-bordered w-full md:w-64" placeholder="Zoeken" value={search} onChange={(e) => { setSearch(e.target.value); setShown(STEP); }} />
        {filters.map((f) => (
          <select key={f.name} aria-label={f.label} className="select select-bordered flex-1 min-w-[140px] md:flex-none md:w-44" value={pick[f.name]} onChange={(e) => { setPick({ ...pick, [f.name]: e.target.value }); setShown(STEP); }}>
            <option value="">{f.label}: alles</option>
            {(typeof f.options === "function" ? f.options(rows || []) : f.options).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        ))}
      </div>
      {error && <div role="alert" className="alert alert-error mb-4">{error}{!rows && <button className="btn btn-sm" onClick={load}>Opnieuw</button>}</div>}
      {!rows ? !error && <p className="opacity-70 py-8">Laden…</p> : <>
        <div className="flex items-center gap-3 mb-2 text-sm min-h-8"><span className="opacity-70">{found.length} {found.length === 1 ? "resultaat" : "resultaten"}</span>{filtered && <button className="link" onClick={reset}>Filters wissen</button>}</div>
        {found.length > 0 && <ul className="bg-base-100 border border-base-300 rounded-box divide-y divide-base-300">
          {found.slice(0, shown).map((r) => (
            <li key={r.id} className="flex items-center gap-2 pr-3">
              <button className="flex-1 min-w-0 text-left p-4 rounded-box hover:bg-base-200 cursor-pointer" onClick={() => setEditing(r)}>{summary(r)}</button>
              {"active" in r && <label className="flex flex-col md:flex-row items-center gap-1 md:gap-2 text-xs md:text-sm shrink-0 py-2 cursor-pointer"><input type="checkbox" className="toggle toggle-primary" checked={!!r.active} aria-label={`${r.title || r.name || r.question} zichtbaar`} onChange={() => toggle(r)} /><span className="w-16 text-center">{r.active ? "Zichtbaar" : "Verborgen"}</span></label>}
            </li>
          ))}
        </ul>}
        {found.length > shown && <button className="btn w-full mt-4" onClick={() => setShown(shown + STEP)}>Toon meer ({found.length - shown})</button>}
        {!found.length && <p className="opacity-70 py-10 text-center">{filtered || rows.length ? "Niets gevonden met deze filters." : "Hier staat nog niets."}</p>}
      </>}
      {editing && <Editor key={editing.id || editing._key || "nieuw"} row={editing} fields={fields} noun={noun} check={check} onSave={save} onDelete={remove} onClose={() => setEditing(null)}
        onCopy={copy && (() => { const { id, ...rest } = editing; setEditing({ ...rest, ...copy, _key: `kopie-${id}` }); })} />}
      {note && <div role="status" className="toast toast-center z-50"><div className="alert alert-success">{note}</div></div>}
    </>
  );
}
export const byCountry = (rows) => [...new Set(rows.map((r) => r.country).filter(Boolean))];
