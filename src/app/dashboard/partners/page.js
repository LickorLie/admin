"use client";
import CrudPage from "../../components/CrudPage";
import { COUNTRY_OPTIONS, countryName } from "../../utils/labels";

const LABEL = [["affiliate", "Affiliate (je krijgt commissie)"], ["partner", "Partner"]];
export default function Partners() {
  return (
    <CrudPage
      table="partners" title="Partners" noun="Partner"
      intro="Vaste partnerlinks, bijvoorbeeld van AWIN. In de app staat er 'Affiliate' bij, zoals de Reclamecode vraagt."
      order={["sort", true]}
      defaults={{ active: true, label: "affiliate", sort: 0 }}
      fields={[
        { name: "name", label: "Naam", required: true },
        { name: "url", label: "Link", type: "url", required: true },
        { name: "description", label: "Korte omschrijving (Engels)", wide: true },
        { name: "category", label: "Categorie", type: "select", options: [["", "Geen"], ["Dating", "Dating"], ["Community", "Community"], ["Shop", "Shop"], ["Travel", "Reizen"], ["Wellness", "Wellness"]] },
        { name: "label", label: "Label", type: "select", options: LABEL },
        { name: "active", label: "Zichtbaar in de app", type: "checkbox" },
        { name: "image_url", label: "Link naar logo", type: "url", more: true },
        { name: "country", label: "Land", type: "select", options: COUNTRY_OPTIONS, more: true },
        { name: "region", label: "Provincie (leeg = heel het land)", more: true },
        { name: "sort", label: "Volgorde (laagste staat bovenaan)", type: "number", more: true },
      ]}
      summary={(r) => (<><div className="font-semibold break-words">{r.name}</div><div className="text-sm opacity-70 truncate">{[r.category, countryName(r.country) || "Overal", r.url].filter(Boolean).join(" · ")}</div></>)}
    />
  );
}
