"use client";
import CrudPage, { byCountry } from "../../components/CrudPage";
import { SPICE, countryName, when, zoneOf } from "../../utils/labels";

const KINDS = ["Party", "Club", "Sauna", "Bar", "Festival", "Cruise", "Workshop"].map((k) => [k, k]);
const future = (r) => new Date(r.ends_on ? `${r.ends_on}T23:59` : r.starts_at) > new Date(Date.now() - 6 * 36e5);

export default function Events() {
  return (
    <CrudPage
      table="events" title="Feesten" noun="Feest"
      intro="Alles in de agenda. Klik op een feest om het te bewerken. Voorbije feesten verdwijnen vanzelf uit de app."
      order={["starts_at", true]}
      defaults={{ active: true, country: "NL", category: "Party" }}
      copy={{ starts_at: null, ends_on: null, featured: false, source: undefined }}
      filters={[
        { name: "time", label: "Wanneer", start: "future", options: [["future", "Komend"], ["past", "Geweest"]], test: (r, v) => future(r) === (v === "future") },
        { name: "country", label: "Land", options: (rows) => byCountry(rows).map((c) => [c, countryName(c)]) },
        { name: "show", label: "Status", options: [["on", "Zichtbaar"], ["off", "Verborgen"], ["top", "Uitgelicht"]], test: (r, v) => (v === "top" ? r.featured : r.active === (v === "on")) },
      ]}
      fields={[
        { name: "title", label: "Naam van het feest", required: true, wide: true },
        { name: "starts_at", label: "Datum en begintijd", type: "datetime", required: true, venueTime: true, help: "In de tijd van de plek zelf." },
        { name: "venue", label: "Club of locatie" },
        { name: "place", type: "place" },
        { name: "url", label: "Link naar tickets of info", type: "url" },
        { name: "spice_level", label: "Sfeer", type: "select", options: SPICE, int: true },
        { name: "description", label: "Omschrijving (Engels)", type: "textarea", wide: true, rows: 3 },
        { name: "active", label: "Zichtbaar in de app", type: "checkbox" },
        { name: "featured", label: "Uitgelicht", help: "Betaalde vermelding, staat bovenaan.", type: "checkbox" },
        { name: "category", label: "Soort", type: "select", options: KINDS, more: true },
        { name: "ends_on", label: "Laatste dag (alleen bij meerdere dagen)", type: "date", more: true },
      ]}
      summary={(r) => (
        <>
          <div className="font-semibold break-words">{r.title} {r.featured && <span className="badge badge-primary badge-sm">Uitgelicht</span>}</div>
          <div className="text-sm opacity-70">{when(r.starts_at, zoneOf(r))}<br className="md:hidden" /><span className="hidden md:inline"> · </span>{[r.venue, r.city, countryName(r.country)].filter(Boolean).join(", ")}</div>
        </>
      )}
    />
  );
}
