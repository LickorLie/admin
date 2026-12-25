"use client";
import CrudPage, { byCountry } from "../../components/CrudPage";
import { countryName } from "../../utils/labels";

const KINDS = [["Club", "Club"], ["Sauna", "Sauna"], ["Hotel", "Hotel"], ["Resort", "Resort"], ["Bar", "Bar"], ["Party", "Feestorganisatie"], ["Other", "Anders"]];
export default function Places() {
  return (
    <CrudPage
      table="places" title="Clubs & plekken" noun="Plek"
      intro="Clubs, sauna's en hotels in de app. Is een club dicht? Zet hem dan op Verborgen; verwijderen hoeft niet."
      order={["name", true]}
      defaults={{ active: true, country: "NL", category: "Club" }}
      filters={[
        { name: "country", label: "Land", options: (rows) => byCountry(rows).map((c) => [c, countryName(c)]) },
        { name: "category", label: "Soort", options: KINDS },
        { name: "show", label: "Status", options: [["on", "Zichtbaar"], ["off", "Verborgen"], ["top", "Partner"]], test: (r, v) => (v === "top" ? r.featured : r.active === (v === "on")) },
      ]}
      fields={[
        { name: "name", label: "Naam", required: true },
        { name: "category", label: "Soort", type: "select", options: KINDS },
        { name: "place", type: "place" },
        { name: "url", label: "Website", type: "url", wide: true },
        { name: "description", label: "Korte omschrijving (Engels)", type: "textarea", wide: true, rows: 3 },
        { name: "active", label: "Zichtbaar in de app", type: "checkbox" },
        { name: "featured", label: "Partner", help: "Betaalde vermelding, staat bovenaan.", type: "checkbox" },
      ]}
      summary={(r) => (
        <>
          <div className="font-semibold break-words">{r.name} {r.featured && <span className="badge badge-primary badge-sm">Partner</span>}</div>
          <div className="text-sm opacity-70">{[KINDS.find(([k]) => k === r.category)?.[1] || r.category, r.city, countryName(r.country)].filter(Boolean).join(", ")}</div>
        </>
      )}
    />
  );
}
