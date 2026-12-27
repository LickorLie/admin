"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import supabase from "../../utils/supabase";
import { Title, recount } from "../../components/Shell";
import { LEVELS, THEMES, TYPES, nameOf, when } from "../../utils/labels";

const REASONS = [["early", "te vroeg"], ["late", "te laat"], ["unclear", "onduidelijk"], ["other", "iets anders"]];

export default function Reports() {
  const [groups, setGroups] = useState(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data, error: e } = await supabase.from("card_reports").select("id,question_id,reason,note,created_at,questions(question,theme,type,level)").eq("status", "pending").order("created_at", { ascending: false }).limit(1000);
    if (e) { setError("Laden is niet gelukt. Ververs de pagina."); return; }
    const by = {};
    for (const r of data) (by[r.question_id] ||= { id: r.question_id, card: r.questions, level: r.questions?.level, rows: [] }).rows.push(r);
    setGroups(Object.values(by).filter((g) => g.card).sort((a, b) => b.rows.length - a.rows.length));
  };
  useEffect(() => { load(); }, []);

  const finish = async (g) => {
    setBusy(true); setError(""); setNote("");
    let bad = false;
    const moved = g.level !== g.card.level;
    if (moved) {
      const { data, error: e } = await supabase.from("questions").update({ level: g.level }).eq("id", g.id).select("id");
      bad = e || !data?.length;
    }
    if (!bad) {
      const { data, error: e } = await supabase.from("card_reports").update({ status: "done" }).in("id", g.rows.map((r) => r.id)).select("id");
      bad = e || !data?.length;
    }
    setBusy(false);
    if (bad) setError("Dat is niet gelukt. Probeer het opnieuw."); else setNote(moved ? `De kaart staat nu in ${nameOf(LEVELS, g.level)}.` : "Afgerond. De kaart is niet veranderd.");
    load(); recount();
  };

  return (
    <>
      <Title intro="Kaarten waar spelers iets over meldden. De kaart met de meeste meldingen staat bovenaan.">Gemelde kaarten</Title>
      {error && <div role="alert" className="alert alert-error mb-4">{error}</div>}
      {note && <div role="status" className="alert alert-success mb-4">{note}</div>}
      {!groups ? !error && <p className="opacity-70 py-8">Laden…</p> : !groups.length ? <p className="opacity-70 py-10 text-center">Je bent helemaal bij.</p> : (
        <ul className="grid gap-3">
          {groups.map((g) => (
            <li key={g.id} className="card bg-base-100 border border-base-300 p-4 gap-2">
              <p className="break-words text-lg leading-snug">{g.card.question}</p>
              <div className="text-sm opacity-70">{[nameOf(THEMES, g.card.theme), nameOf(TYPES, g.card.type), nameOf(LEVELS, g.card.level)].join(" · ")}</div>
              <div className="flex flex-wrap gap-2">{REASONS.map(([k, l]) => { const n = g.rows.filter((r) => r.reason === k).length; return n > 0 && <span key={k} className="badge badge-secondary h-auto py-1">{n} keer {l}</span>; })}</div>
              {g.rows.some((r) => r.note) && <ul className="grid gap-1 text-sm border-l-2 border-base-300 pl-3">{g.rows.filter((r) => r.note).map((r) => <li key={r.id} className="break-words">“{r.note}” <span className="opacity-60">{when(r.created_at)}</span></li>)}</ul>}
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <select aria-label="Level van deze kaart" className="select select-bordered w-auto" value={g.level} onChange={(e) => setGroups(groups.map((x) => (x.id === g.id ? { ...x, level: e.target.value } : x)))}>{LEVELS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                <button className="btn btn-primary" disabled={busy} onClick={() => finish(g)}>{g.level !== g.card.level ? "Verplaats en rond af" : "Afronden"}</button>
                <Link className="btn btn-ghost" href={`/dashboard/kaarten?open=${g.id}`}>Tekst aanpassen</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
