"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import supabase from "../utils/supabase";
import { Title, openCounts } from "../components/Shell";
import { countryName, when, zoneOf } from "../utils/labels";

const Row = ({ href, title, sub, badge }) => (
  <li><Link href={href} className="flex items-center gap-3 p-4 hover:bg-base-200 rounded-box min-h-14"><span className="flex-1 min-w-0"><b className="block break-words">{title}</b>{sub && <span className="text-sm opacity-70 block truncate">{sub}</span>}</span>{badge != null && <span className="badge badge-primary">{badge}</span>}</Link></li>
);
const Block = ({ title, link, children }) => (
  <section className="mb-7"><div className="flex justify-between items-baseline mb-2"><h2 className="font-serif text-2xl">{title}</h2>{link && <Link className="link text-sm py-2" href={link}>Alles bekijken</Link>}</div>{children}</section>
);
const list = "bg-base-100 border border-base-300 rounded-box divide-y divide-base-300";
const ADD = [["/dashboard/events?nieuw=1", "Feest toevoegen"], ["/dashboard/places?nieuw=1", "Plek toevoegen"], ["/dashboard/kaarten?nieuw=1", "Kaart toevoegen"], ["/dashboard/posts?nieuw=1", "Artikel schrijven"]];

export default function Home() {
  const [d, setD] = useState(null);
  const [error, setError] = useState(false);
  const load = async () => {
    setError(false);
    try {
      const now = new Date().toISOString(), week = new Date(Date.now() - 7 * 864e5).toISOString();
      const must = async (q) => { const r = await q; if (r.error) throw r.error; return r; };
      const n = (t) => supabase.from(t).select("id", { count: "exact", head: true });
      const [open, broken, next, places, cards, mail, polls, deals, reviews] = await Promise.all([
        openCounts(),
        must(supabase.from("agenda_feeds").select("id,url,venue,last_problem").eq("status", "approved").not("last_problem", "is", null)),
        must(supabase.from("events").select("id,title,starts_at,venue,city,country,region", { count: "exact" }).eq("active", true).gte("starts_at", now).order("starts_at").limit(5)),
        must(n("places").eq("active", true)), must(n("questions")),
        must(supabase.from("contact").select("id,name,message,created_at").gte("created_at", week).order("created_at", { ascending: false }).limit(3)),
        must(n("polls").eq("active", true).gt("starts_at", now)),
        must(supabase.from("sponsors").select("id,title,section,is_fullscreen,ends_at")),
        must(supabase.from("card_reviews").select("question_id", { count: "exact", head: true }).is("verdict", null)),
      ]);
      setD({ open, broken: broken.data, next: next.data, parties: next.count, places: places.count, cards: cards.count, mail: mail.data, polls: polls.count, deals: deals.data, reviews: reviews.count });
    } catch { setError(true); }
  };
  useEffect(() => { load(); }, []);

  if (error) return <div role="alert" className="alert alert-error">Laden is niet gelukt.<button className="btn btn-sm" onClick={load}>Opnieuw</button></div>;
  if (!d) return <p className="opacity-70 py-8">Laden…</p>;
  const full = d.deals.filter((x) => x.is_fullscreen).length, ended = d.deals.filter((x) => x.ends_at && new Date(x.ends_at) < new Date()).length, lost = d.deals.filter((x) => !x.is_fullscreen && !x.section).length;
  const todo = [
    d.open.subs > 0 && { href: "/dashboard/aanvragen", title: "Aangeleverde feesten beoordelen", badge: d.open.subs },
    d.open.feeds > 0 && { href: "/dashboard/aanvragen?tab=feeds", title: "Agendalinks beoordelen", badge: d.open.feeds },
    d.open.cards > 0 && { href: "/dashboard/submissions", title: "Kaarten van spelers beoordelen", badge: d.open.cards },
    d.open.reports > 0 && { href: "/dashboard/rapporten", title: "Gemelde kaarten bekijken", badge: d.open.reports },
    d.broken.length > 0 && { href: "/dashboard/aanvragen?tab=feeds", title: "Agendalink werkt niet goed", sub: d.broken.map((f) => f.venue || f.url).join(", ") },
    d.reviews > 0 && { href: "/dashboard/beoordelen", title: "Kaarten beoordelen", sub: `Nog ${d.reviews} van de 300. Steeds 20 of 30 is genoeg.` },
    d.polls < 2 && { href: "/dashboard/polls", title: "Nieuwe vraag van de week klaarzetten", sub: d.polls ? "Er staat er nog één klaar." : "Er staat niets meer klaar." },
    full > 1 && { href: "/dashboard/sponsors", title: "Te veel deals op volledig scherm", sub: "Laat er één aan, anders toont de app er geen." },
    lost > 0 && { href: "/dashboard/sponsors", title: "Deal zonder rubriek", sub: "Niet te zien in de app." },
    ended > 0 && { href: "/dashboard/sponsors", title: "Afgelopen deals vervangen", sub: ended === 1 ? "1 deal is afgelopen en niet meer te zien." : `${ended} deals zijn afgelopen en niet meer te zien.` },
  ].filter(Boolean);
  return (
    <>
      <Title>Overzicht</Title>
      <Block title="Te doen">{todo.length ? <ul className={list}>{todo.map((t) => <Row key={t.title} {...t} />)}</ul> : <p className={`${list} p-4`}>Je bent helemaal bij.</p>}</Block>
      <Block title="Snel toevoegen"><div className="grid grid-cols-2 md:grid-cols-4 gap-2">{ADD.map(([h, l]) => <Link key={h} href={h} className="btn bg-base-100 h-auto min-h-12 py-2">{l}</Link>)}</div></Block>
      <Block title="Volgende feesten" link="/dashboard/events"><ul className={list}>{d.next.map((e) => <Row key={e.id} href={`/dashboard/events?open=${e.id}`} title={e.title} sub={`${when(e.starts_at, zoneOf(e))} · ${[e.venue, e.city || countryName(e.country)].filter(Boolean).join(", ")}`} />)}{!d.next.length && <li className="p-4">Er staan geen feesten gepland.</li>}</ul></Block>
      {d.mail.length > 0 && <Block title="Nieuwe berichten" link="/dashboard/contact"><ul className={list}>{d.mail.map((m) => <Row key={m.id} href="/dashboard/contact" title={m.name || "Onbekend"} sub={m.message} />)}</ul></Block>}
      <p className="opacity-70">Nu in de app: {d.parties} komende feesten, {d.places} clubs en plekken, {d.cards} spelkaarten.</p>
    </>
  );
}
