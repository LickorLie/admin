"use client";
import CrudPage from "../../components/CrudPage";
import { COUNTRY_OPTIONS, countryName, when } from "../../utils/labels";

const SECTION = [["game", "Voor het spel"], ["party", "Voor het feest"], ["meet", "Mensen ontmoeten"]];
const over = (r) => r.ends_at && new Date(r.ends_at) < new Date();
const place = (r) => (r.is_fullscreen ? "Volledig scherm" : SECTION.find(([k]) => k === r.section)?.[1]);

export default function Sponsors() {
  return (
    <CrudPage
      table="sponsors" title="Deals & advertenties" noun="Deal"
      intro="Deals op de pagina Deals in de app, en de advertentie van 10 seconden bij het openen."
      defaults={{ is_fullscreen: false, label: "affiliate", country: "NL", section: "game" }}
      check={(f) => !f.is_fullscreen && !f.section ? "Kies bij Rubriek waar de deal moet staan. Zonder rubriek is hij niet te zien." : ""}
      filters={[{ name: "state", label: "Status", options: [["on", "Loopt nu"], ["off", "Afgelopen"]], test: (r, v) => !!over(r) === (v === "off") }]}
      notice={(rows) => {
        const n = rows.filter((r) => r.is_fullscreen).length, lost = rows.filter((r) => !r.is_fullscreen && !r.section);
        return (<>
          {n > 1 && <div role="alert" className="alert alert-warning mb-4">Er staan {n} deals op Volledig scherm. Dan toont de app er geen. Laat er maar één aan staan.</div>}
          {lost.length > 0 && <div role="alert" className="alert alert-warning mb-4">Niet te zien in de app, want er is geen rubriek gekozen: {lost.map((r) => r.title).join(", ")}.</div>}
        </>);
      }}
      fields={[
        { name: "title", label: "Titel (Engels)", required: true },
        { name: "brand", label: "Merk", placeholder: "Easytoys" },
        { name: "link", label: "Link (AWIN of partner)", type: "url", required: true },
        { name: "section", label: "Rubriek", type: "select", options: SECTION },
        { name: "discount", label: "Korting", placeholder: "20% OFF" },
        { name: "perk", label: "Voordeel in één zin (Engels)" },
        { name: "description", label: "Omschrijving (Engels)", type: "textarea", wide: true, rows: 3 },
        { name: "image", label: "Link naar afbeelding", type: "url" },
        { name: "ends_at", label: "Stopt op", type: "datetime", help: "Leeg = blijft staan." },
        { name: "is_fullscreen", label: "Volledig scherm bij openen", help: "Maar één deal tegelijk.", type: "checkbox" },
        { name: "featured", label: "Pick of the week", type: "checkbox" },
        { name: "country", label: "Land", type: "select", options: COUNTRY_OPTIONS, more: true },
        { name: "region", label: "Provincie (leeg = heel het land)", more: true },
        { name: "label", label: "Label", type: "select", options: [["affiliate", "Affiliate"], ["partner", "Partner"]], more: true },
        { name: "cta", label: "Tekst op de knop", placeholder: "Shop now", more: true },
        { name: "sort", label: "Volgorde (laagste staat bovenaan)", type: "number", more: true },
        { name: "keywords", label: "Woorden op een kaart waarbij deze deal past", type: "list", rows: 3, nullable: true, help: "Eén per regel, in het Engels. Bijvoorbeeld blindfold.", more: true },
      ]}
      summary={(r) => (
        <div className="flex gap-3 items-center">
          {r.image && <img src={r.image} alt="" loading="lazy" className="w-16 h-12 object-cover rounded shrink-0" />}
          <div className="min-w-0">
            <div className="font-semibold break-words">{r.title} {over(r) ? <span className="badge badge-sm">Afgelopen</span> : r.featured && <span className="badge badge-sm badge-primary">Pick of the week</span>}</div>
            <div className="text-sm opacity-70">{[place(r) || "Geen rubriek", r.discount, countryName(r.country) || "Overal", r.ends_at && `t/m ${when(r.ends_at)}`].filter(Boolean).join(" · ")}</div>
          </div>
        </div>
      )}
    />
  );
}
