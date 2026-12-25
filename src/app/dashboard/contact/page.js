"use client";
import { useEffect, useState } from "react";
import supabase from "../../utils/supabase";
import { Title } from "../../components/Shell";
import { when } from "../../utils/labels";

export default function Contact() {
  const [rows, setRows] = useState(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const load = async () => {
    const { data, error: e } = await supabase.from("contact").select("*").order("created_at", { ascending: false }).limit(1000);
    if (e) setError("Laden is niet gelukt. Ververs de pagina."); else setRows(data);
  };
  useEffect(() => { load(); }, []);
  const remove = async (c) => {
    if (!window.confirm(`Bericht van ${c.name || "onbekend"} verwijderen? Dit kan niet ongedaan worden gemaakt.`)) return;
    const { data, error: e } = await supabase.from("contact").delete().eq("id", c.id).select("id");
    if (e || !data?.length) setError("Verwijderen is niet gelukt."); else { setError(""); load(); }
  };
  const found = (rows || []).filter((c) => [c.name, c.email, c.type, c.message].join(" ").toLowerCase().includes(search.toLowerCase()));
  return (
    <>
      <Title intro="Berichten uit het contactformulier. Beantwoorden opent je mailprogramma; kies daar je zakelijke adres als afzender.">Berichten</Title>
      <input type="search" aria-label="Zoeken" placeholder="Zoeken" className="input input-bordered w-full md:w-64 mb-4" value={search} onChange={(e) => setSearch(e.target.value)} />
      {error && <div role="alert" className="alert alert-error mb-4">{error}</div>}
      {!rows ? !error && <p className="opacity-70 py-8">Laden…</p> : !found.length ? <p className="opacity-70 py-10 text-center">{search ? "Niets gevonden." : "Er zijn geen berichten."}</p> : (
        <ul className="grid gap-3">
          {found.map((c) => (
            <li key={c.id} className="card bg-base-100 border border-base-300 p-4 gap-2">
              <div className="flex flex-wrap justify-between gap-x-4"><b>{c.name || "Onbekend"}</b><span className="text-sm opacity-70">{when(c.created_at)}</span></div>
              <div className="text-sm opacity-70 break-words">{[c.email, c.type].filter(Boolean).join(" · ")}</div>
              <p className="whitespace-pre-wrap break-words">{c.message}</p>
              <div className="flex gap-2 mt-1">
                {c.email && <a className="btn btn-primary" href={`mailto:${encodeURIComponent(c.email)}?subject=${encodeURIComponent("Re: Lick or Lie")}&body=${encodeURIComponent(`Hi ${c.name || ""},\n\n`)}`}>Beantwoorden</a>}
                <button className="btn btn-ghost text-error" onClick={() => remove(c)}>Verwijderen</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
