"use client";
import { useEffect, useState } from "react";
import CrudPage from "../../components/CrudPage";
import supabase from "../../utils/supabase";
import { when } from "../../utils/labels";

function Results({ poll }) {
  const [counts, setCounts] = useState(null);
  useEffect(() => {
    supabase.rpc("poll_results", { p_poll: poll.id }).then(({ data }) => setCounts(data || []));
  }, [poll.id]);
  if (!counts) return null;
  const total = counts.reduce((a, c) => a + Number(c.votes), 0);
  return (
    <div className="text-sm opacity-70 mt-1">
      {(poll.options || []).map((o, i) => {
        const n = Number(counts.find((c) => c.option_index === i)?.votes || 0);
        return <span key={i} className="mr-3">{o}: {n} ({total ? Math.round((n / total) * 100) : 0}%)</span>;
      })}
      · {total} stemmen
    </div>
  );
}

/* De app toont de nieuwste zichtbare vraag die al begonnen is */
let nowId;
const state = (r) => (!r.active ? "Verborgen" : new Date(r.starts_at) > new Date() ? "Gepland" : r.id === nowId ? "Nu in de app" : "Geweest");

export default function Polls() {
  return (
    <CrudPage
      table="polls" title="Vraag van de week" noun="Vraag"
      intro="Elke vraag komt vanzelf in de app op de startdatum en blijft staan tot de volgende begint."
      order={["starts_at", false]}
      defaults={{ active: true }}
      check={(f) => { const n = f.options.split("\n").filter((x) => x.trim()).length; return n < 2 || n > 5 ? "Vul 2 tot 5 antwoorden in, elk op een eigen regel." : ""; }}
      notice={(rows) => {
        nowId = rows.find((r) => r.active && new Date(r.starts_at) <= new Date())?.id;
        const last = rows.find((r) => r.active);
        return last && new Date(last.starts_at) < new Date(Date.now() + 7 * 864e5) ? <div role="alert" className="alert alert-warning mb-4">Er staan bijna geen nieuwe vragen meer klaar. Voeg er een paar toe.</div> : null;
      }}
      fields={[
        { name: "question", label: "Vraag (Engels)", required: true, wide: true },
        { name: "options", label: "Antwoorden, één per regel", type: "list", required: true, wide: true, help: "Verander de volgorde niet als er al gestemd is." },
        { name: "starts_at", label: "Start op", type: "datetime", help: "Leeg = nu meteen." },
        { name: "active", label: "Zichtbaar in de app", type: "checkbox" },
      ]}
      beforeSave={(p) => ({ ...p, starts_at: p.starts_at || new Date().toISOString() })}
      summary={(r) => (
        <>
          <div className="font-semibold break-words">{r.question} <span className={`badge badge-sm ${state(r) === "Nu in de app" ? "badge-success" : ""}`}>{state(r)}</span></div>
          <div className="text-sm opacity-70">{when(r.starts_at)}</div>
          {new Date(r.starts_at) <= new Date() && <Results poll={r} />}
        </>
      )}
    />
  );
}
