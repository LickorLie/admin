"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import supabase from "../../utils/supabase";
import { Title } from "../../components/Shell";
import { LEVELS, THEMES, TYPES, nameOf } from "../../utils/labels";

/* Antwoorden gaan eerst naar dit apparaat en dan pas naar de database: zo werkt het ook zonder internet */
const KEY = "beoordelen-wacht", FILTER = "beoordelen-thema";
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* vol of niet toegestaan */ } };
const rank = (l) => LEVELS.findIndex(([k]) => k === l);
const VERDICTS = [["early", "Te vroeg"], ["good", "Goed"], ["late", "Te laat"], ["unclear", "Onduidelijk"]];

export default function Review() {
  const [rows, setRows] = useState(null);
  const [failed, setFailed] = useState(false);
  const [theme, setTheme] = useState("");
  const [at, setAt] = useState(null); // question_id van de kaart in beeld
  const [note, setNote] = useState("");
  const [hidden, setHidden] = useState(false);
  const [waiting, setWaiting] = useState(0);
  const [problem, setProblem] = useState("");
  const queue = useRef({});
  const busy = useRef(false);

  const flush = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    let bad = "";
    for (let id; (id = Object.keys(queue.current)[0]); ) {
      const item = queue.current[id];
      const { data, error } = await supabase.from("card_reviews").update(item).eq("question_id", id).select("question_id");
      if (error || !data?.length) { bad = error && !error.code ? "net" : "login"; break; }
      // Intussen opnieuw aangepast? Dan blijft de nieuwste staan voor de volgende ronde
      if (queue.current[id] === item) delete queue.current[id];
      write(KEY, queue.current);
    }
    busy.current = false;
    setWaiting(Object.keys(queue.current).length);
    setProblem(bad);
  }, []);

  const load = useCallback(async () => {
    setFailed(false);
    const { data, error } = await supabase.from("card_reviews").select("question_id,sort,proposed,verdict,level,note,questions(question,theme,type)").order("sort").limit(1000);
    if (error) { setFailed(true); return; }
    queue.current = read(KEY, {});
    const list = data.filter((r) => r.questions).map((r) => ({ ...r, ...queue.current[r.question_id] }));
    const t = read(FILTER, "");
    setTheme(t);
    setRows(list);
    setAt((list.find((r) => !r.verdict && (!t || r.questions.theme === t)) || {}).question_id ?? null);
    flush();
  }, [flush]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const again = () => { if (Object.keys(queue.current).length) flush(); };
    const t = setInterval(again, 10000);
    window.addEventListener("online", again);
    return () => { clearInterval(t); window.removeEventListener("online", again); };
  }, [flush]);

  const list = useMemo(() => (rows || []).filter((r) => !theme || r.questions.theme === theme), [rows, theme]);
  const i = list.findIndex((r) => r.question_id === at);
  const card = list[i];
  const done = list.filter((r) => r.verdict).length;
  useEffect(() => { setNote(card?.note || ""); /* eslint-disable-next-line */ }, [at]);

  const save = (patch) => {
    const item = { verdict: card.verdict ?? null, level: card.level ?? null, note: note.trim() || null, ...patch, updated_at: new Date().toISOString() };
    queue.current[card.question_id] = item;
    write(KEY, queue.current);
    setWaiting(Object.keys(queue.current).length);
    const next = rows.map((r) => (r.question_id === card.question_id ? { ...r, ...item } : r));
    setRows(next);
    flush();
    return next;
  };
  const keepNote = () => { if (card && (note.trim() || null) !== (card.note || null)) return save({}); return rows; };
  /* Nieuw antwoord: door naar de volgende open kaart. Antwoord aangepast: gewoon de kaart hierna. */
  const forward = (all) => {
    const l = all.filter((r) => !theme || r.questions.theme === theme);
    const next = (card.verdict ? l[i + 1] : l.slice(i + 1).find((r) => !r.verdict)) || l.find((r) => !r.verdict);
    setAt(next && next.question_id !== at ? next.question_id : null);
  };
  const answer = (verdict, level = null) => forward(save({ verdict, level }));
  const pickLevel = (l) => {
    const d = rank(l) - rank(card.proposed);
    // Hoort de kaart in een hoger level, dan kwam ze te vroeg
    answer(d > 0 ? "early" : d < 0 ? "late" : "good", d ? l : null);
  };
  const go = (step) => { keepNote(); const r = list[i + step]; if (r) setAt(r.question_id); };
  const choose = (t) => {
    keepNote();
    setTheme(t); write(FILTER, t);
    setAt(((rows || []).find((r) => !r.verdict && (!t || r.questions.theme === t)) || {}).question_id ?? null);
  };

  if (failed) return <div role="alert" className="alert alert-error">Laden is niet gelukt. Controleer je internet.<button className="btn btn-sm" onClick={load}>Opnieuw</button></div>;
  if (!rows) return <p className="opacity-70 py-8">Laden…</p>;
  const last = [...list].reverse().find((r) => r.verdict);

  return (
    <div className="max-w-xl mx-auto">
      <Title>Kaarten beoordelen</Title>
      <div role="group" aria-label="Thema" className="grid grid-cols-4 gap-1.5 mb-1">
        {[["", "Alles"], ["lovers", "Lovers"], ["friends", "Friends"], ["🍍", "Spicy"]].map(([k, l]) => (
          <button key={k} aria-pressed={theme === k} className={`btn px-1 ${theme === k ? "btn-neutral" : "bg-base-100"}`} onClick={() => choose(k)}>{l}</button>
        ))}
      </div>
      <div className="flex justify-between items-center gap-1">
        <button className="btn btn-ghost px-2" disabled={!card || i <= 0} onClick={() => go(-1)}>‹ Terug</button>
        <span className="text-sm text-center leading-tight"><b>{done} van {list.length}</b> gedaan<span role="status" className={`block ${problem === "login" ? "text-error font-semibold" : "opacity-70"}`}>{problem === "login" ? "Niet bewaard. Log opnieuw in." : waiting ? `${waiting} ${waiting === 1 ? "wacht" : "wachten"} op internet` : card ? `Kaart ${i + 1}` : ""}</span></span>
        <button className="btn btn-ghost px-2" disabled={!card || i >= list.length - 1} onClick={() => go(1)}>{card?.verdict ? "Volgende" : "Overslaan"} ›</button>
      </div>
      <progress className="progress progress-primary w-full my-2 block" value={done} max={list.length || 1} aria-label="Voortgang" />

      {!card ? (
        <div className="card bg-base-100 border border-base-300 p-6 gap-4 text-center">
          <h2 className="font-serif text-3xl">{done === list.length ? "Alles is beoordeeld 🎉" : "Je bent aan het eind"}</h2>
          <p>{done === list.length ? "Geef Claude een seintje, dan worden de overige kaarten ingedeeld." : `Er staan nog ${list.length - done} kaarten open.`}</p>
          {done < list.length && <button className="btn btn-primary min-h-12" onClick={() => setAt(list.find((r) => !r.verdict).question_id)}>Verder met de open kaarten</button>}
          {last && <button className="btn min-h-12" onClick={() => setAt(last.question_id)}>Terug naar de laatste kaart</button>}
        </div>
      ) : (
        <>
          <section key={at} aria-label="Kaart" className="card bg-base-100 border border-base-300 p-3 sm:p-4 gap-2">
            <div className="flex justify-between items-center gap-2 text-sm">
              <span className="font-semibold">{nameOf(THEMES, card.questions.theme)} · {nameOf(TYPES, card.questions.type)}</span>
              <button className="btn btn-ghost btn-sm min-h-11 -my-2" aria-pressed={hidden} onClick={() => setHidden(!hidden)}>{hidden ? "Toon tekst" : "Verberg tekst"}</button>
            </div>
            <p className="text-xl leading-snug min-h-[5.5rem] break-words" aria-live="polite">{hidden ? <span className="opacity-60">Tekst verborgen</span> : card.questions.question.split(/(\[partner\])/i).map((s, n) => /^\[partner\]$/i.test(s) ? <b key={n} className="text-primary">partner</b> : s)}</p>
            <div>
              <div className="text-sm opacity-70 mb-1.5">Rood is mijn voorstel. Of tik het juiste level aan.</div>
              <div role="group" aria-label="Level" className="grid grid-cols-5 gap-1">
                {LEVELS.map(([k, , short], n) => {
                  const mine = k === card.proposed, picked = card.level === k;
                  return <button key={k} aria-label={`Level ${n + 1}: ${short}${mine ? ", voorstel" : ""}`} aria-pressed={picked} onClick={() => pickLevel(k)} className={`btn h-13 min-w-0 px-0.5 flex-col gap-0 leading-tight ${picked ? "btn-neutral" : mine ? "btn-primary" : "bg-base-200"}`}><span className="text-base">{n + 1}</span><span className="text-[11px] max-[359px]:text-[10px] max-[359px]:leading-none tracking-tight">{short}</span></button>;
                })}
              </div>
            </div>
          </section>
          <div role="group" aria-label="Je oordeel" className="grid grid-cols-2 gap-2 mt-2">
            {VERDICTS.map(([k, l]) => <button key={k} aria-pressed={card.verdict === k} className={`btn h-13 text-base ${card.verdict === k ? "btn-neutral" : "bg-base-100"}`} onClick={() => answer(k)}>{l}</button>)}
          </div>
          <input aria-label="Opmerking" placeholder="Opmerking (mag leeg blijven)" maxLength={500} className="input input-bordered w-full h-12 mt-2 text-base" value={note} onChange={(e) => setNote(e.target.value)} onBlur={keepNote} />
        </>
      )}
    </div>
  );
}
