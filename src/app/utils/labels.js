import zones from "./eventZones.json";

export const THEMES = [["friends", "Friends"], ["lovers", "Lovers"], ["🍍", "Spicy 🍍"]];
/* Links de vaste code in de database, daarna de naam in het spel (sinds 28-12-2026: Hot heet Flirty, Spicy heet Naughty) */
export const LEVELS = [["Sweet", "1 · Sweet", "Sweet"], ["Hot", "2 · Flirty", "Flirty"], ["Sexy", "3 · Sexy", "Sexy"], ["Spicy", "4 · Naughty", "Naughty"], ["WetnWild", "5 · Wet & Wild", "Wet & Wild"]];
export const TYPES = [["truth", "Truth"], ["dare", "Dare"]];
export const SPICE = [["", "Onbekend"], ["1", "Flirty (geen playroom)"], ["2", "Playful (playroom mag)"], ["3", "Wild (playrooms centraal)"]];
export const nameOf = (list, v) => list.find(([k]) => k === String(v ?? ""))?.[1] ?? v;

const CODES = "AT AU BE BR CA CH CO CY CZ DE DK DO EE ES FI FR GB GR HR HU IE IL IS IT JM JP LT LU LV MT MX NL NO NZ PL PT RO RS SE SI SK TH TR US ZA".split(" ");
let names;
export const countryName = (c) => {
  if (!c) return "";
  try { names ||= new Intl.DisplayNames(["nl"], { type: "region" }); return names.of(c); } catch { return c; }
};
const FIRST = ["NL", "BE"];
export const COUNTRIES = [...FIRST, ...CODES.filter((c) => !FIRST.includes(c)).sort((a, b) => countryName(a).localeCompare(countryName(b), "nl"))].map((c) => [c, countryName(c)]);
export const COUNTRY_OPTIONS = [["", "Overal"], ...COUNTRIES];

/* Tijden horen bij de plek van het feest: 21:00 in New York blijft 21:00 */
export const zoneOf = (h) => h.country !== "US" ? zones.countries[h.country] || "Europe/Amsterdam" : Object.entries(zones.US).find(([, l]) => l.includes(h.region))?.[0] || "America/New_York";
export const toLocal = (iso, tz) => new Date(iso).toLocaleString("sv-SE", { timeZone: tz }).slice(0, 16).replace(" ", "T");
export const toUtc = (local, tz) => {
  const want = Date.parse(`${local}Z`);
  let t = want;
  for (let i = 0; i < 2; i++) t += want - Date.parse(`${toLocal(t, tz)}Z`);
  return new Date(t).toISOString();
};
export const when = (iso, tz = "Europe/Amsterdam") => iso ? new Date(iso).toLocaleString("nl-NL", { timeZone: tz, weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
export const isLive = (iso) => new Date(iso) <= new Date();
