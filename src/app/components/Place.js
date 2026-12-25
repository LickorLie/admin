"use client";
import { useState } from "react";
import { COUNTRIES, zoneOf } from "../utils/labels";

export const F = ({ label, children, wide }) => <label className={`block min-w-0 ${wide ? "md:col-span-2" : ""}`}><span className="text-sm font-medium block mb-1">{label}</span>{children}</label>;
export const input = "input input-bordered w-full";
/* Zelfde namen als in de agenda, zodat het feest op de juiste regiopagina komt */
const REGION = { "North Holland": "Noord-Holland", "South Holland": "Zuid-Holland", "North Brabant": "Noord-Brabant", Frisia: "Friesland", Guelders: "Gelderland", Zealand: "Zeeland", Antwerp: "Antwerpen", "East Flanders": "Oost-Vlaanderen", "West Flanders": "West-Vlaanderen", "Flemish Brabant": "Vlaams-Brabant" };
const CITY = { Antwerp: "Antwerpen", "The Hague": "Den Haag", Brussels: "Brussel", Ghent: "Gent", Bruges: "Brugge" };

/* Stad opzoeken: vult land, provincie, coördinaten en tijdzone, zodat het feest op de juiste plek in de agenda komt */
export default function Place({ v, set, need = true }) {
  const [hits, setHits] = useState(null);
  const find = async () => {
    setHits([]);
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&accept-language=en&q=${encodeURIComponent([v.city, v.country].filter(Boolean).join(", "))}`).then((x) => x.json()).catch(() => []);
    const list = r.map((d) => { const a = d.address || {}, country = (a.country_code || "").toUpperCase(), low = ["NL", "BE"].includes(country), c = a.city || a.town || a.village || a.municipality || d.name; let r1 = (country === "BE" ? a.county || a.province : a.province) || a.state || ""; if (low) r1 = REGION[r1] || r1; if (country === "BE" && r1 === "Limburg") r1 = "Limburg (BE)"; return { city: (low && CITY[c]) || c, country, region: r1, lat: Math.round(d.lat * 100) / 100, lng: Math.round(d.lon * 100) / 100, label: d.display_name }; });
    setHits(list.length ? list : false);
  };
  return (
    <>
      <div className="min-w-0"><F label={need ? "Stad *" : "Stad"}>
        <div className="flex gap-2"><input className={input} value={v.city || ""} onChange={(e) => set({ city: e.target.value, lat: null, lng: null })} /><button type="button" className="btn" disabled={!v.city} onClick={find}>Zoek</button></div></F>
        {hits === false && <span className="text-sm text-error">Niet gevonden</span>}
        {hits?.map?.((h) => <button key={h.label} type="button" className="btn btn-sm btn-ghost justify-start text-left w-full h-auto py-1" onClick={() => { const { label, ...rest } = h; set({ ...rest, tz: zoneOf(h) }); setHits(null); }}>{h.label}</button>)}
        {v.city && v.lat == null && <span className="text-sm block mt-1">Klik op Zoek en kies de stad: dan werkt de afstand in de agenda.</span>}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <F label={need ? "Land *" : "Land"}><select className="select select-bordered w-full" value={v.country || ""} onChange={(e) => set({ country: e.target.value })}><option value="">Kies…</option>{v.country && !COUNTRIES.some(([c]) => c === v.country) && <option value={v.country}>{v.country}</option>}{COUNTRIES.map(([c, l]) => <option key={c} value={c}>{l}</option>)}</select></F>
        <F label="Provincie"><input className={input} value={v.region || ""} onChange={(e) => set({ region: e.target.value })} /></F>
      </div>
    </>
  );
}
