"use client";
import { useEffect, useState } from "react";
import supabase from "../../utils/supabase";
import { Title, recount } from "../../components/Shell";
import { LEVELS, THEMES, TYPES, nameOf } from "../../utils/labels";

export default function Submissions() {
  const [rows, setRows] = useState(null);
  const [tab, setTab] = useState("pending");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data, error: e } = await supabase.from("card_submissions").select("*").eq("status", tab).order("created_at", { ascending: tab === "pending" }).limit(300);
    if (e) setError("Laden is niet gelukt. Ververs de pagina."); else setRows(data || []);
  };
  useEffect(() => { setRows(null); setNote(""); setError(""); load(); /* eslint-disable-next-line */ }, [tab]);

  const update = (id, patch) => setRows(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  /* Eerst de status omzetten: zo kan een kaart nooit dubbel in het spel komen */
  const decide = async (r, status) => {
    if (status === "approved" && !r.question.trim()) { setError("De kaart is leeg."); return; }
    setError(""); setNote(""); setBusy(true);
    const { data, error: e } = await supabase.from("card_submissions").update({ status, question: r.question, theme: r.theme, level: r.level, type: r.type }).eq("id", r.id).eq("status", "pending").select("id");
    let bad = e || !data?.length;
    if (!bad && status === "approved") {
      const { error: e2 } = await supabase.from("questions").insert([{ theme: r.theme, level: r.level, type: r.type, question: r.question.trim(), requirespartner: /\[partner\]/i.test(r.question), timer: r.type === "dare" ? 30 : 1 }]);
      if (e2) { bad = true; await supabase.from("card_submissions").update({ status: "pending" }).eq("id", r.id); }
    }
    setBusy(false);
    if (bad) { setError("Dat is niet gelukt. Probeer het opnieuw."); return; }
    setNote(status === "approved" ? "De kaart zit nu in het spel." : "Afgewezen."); load(); recount();
  };
  const Pick = ({ r, name, label, list }) => <select aria-label={label} className="select select-bordered w-auto flex-1 md:flex-none" value={r[name] || ""} onChange={(e) => update(r.id, { [name]: e.target.value })}>{!list.some(([k]) => k === r[name]) && <option value={r[name] || ""}>{r[name] || label}</option>}{list.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>;

  return (
    <>
        <Title intro="Pas zo nodig de tekst aan. Na goedkeuren zit de kaart meteen in het spel.">Kaarten van spelers</Title>
        <div role="tablist" className="tabs tabs-box mb-4 w-fit">
          {[["pending", "Te beoordelen"], ["approved", "Goedgekeurd"], ["rejected", "Afgewezen"]].map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} className={`tab ${tab === k ? "tab-active" : ""}`} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>
        {error && <div role="alert" className="alert alert-error mb-4">{error}</div>}
        {note && <div role="status" className="alert alert-success mb-4">{note}</div>}
        {!rows ? !error && <p className="opacity-70 py-8">Laden…</p> : <div className="grid gap-3">
          {rows.map((r) => (
            <div key={r.id} className="card bg-base-100 border border-base-300 p-4 gap-3">
              {tab === "pending" ? (
                <>
                  <textarea aria-label="Tekst op de kaart" className="textarea textarea-bordered w-full" rows={3} value={r.question} onChange={(e) => update(r.id, { question: e.target.value })} />
                  <div className="flex flex-wrap gap-2 items-center">
                    {Pick({ r, name: "theme", label: "Editie", list: THEMES })}{Pick({ r, name: "type", label: "Soort", list: TYPES })}{Pick({ r, name: "level", label: "Niveau", list: LEVELS })}
                    <span className="text-sm opacity-70">{new Date(r.created_at).toLocaleDateString("nl-NL")}</span>
                    <div className="flex gap-2 ml-auto">
                      <button className="btn btn-ghost text-error" disabled={busy} onClick={() => decide(r, "rejected")}>Afwijzen</button>
                      <button className="btn btn-primary" disabled={busy} onClick={() => decide(r, "approved")}>Goedkeuren</button>
                    </div>
                  </div>
                </>
              ) : (
                <><div className="break-words">{r.question}</div><div className="text-sm opacity-70">{[nameOf(THEMES, r.theme), nameOf(LEVELS, r.level), nameOf(TYPES, r.type)].filter(Boolean).join(" · ")}</div></>
              )}
            </div>
          ))}
          {!rows.length && <p className="opacity-70 py-8 text-center">{tab === "pending" ? "Je bent helemaal bij." : "Hier staat nog niets."}</p>}
        </div>}
    </>
  );
}
