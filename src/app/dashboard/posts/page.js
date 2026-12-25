"use client";
import CrudPage from "../../components/CrudPage";
import { COUNTRY_OPTIONS, when } from "../../utils/labels";

const STATUS = [["draft", "Concept"], ["published", "Gepubliceerd"]];
export default function Posts() {
  return (
    <CrudPage
      table="posts" title="Blog" noun="Artikel"
      intro="Een concept zie je alleen hier. Zet de status op Gepubliceerd om het in de app te tonen."
      defaults={{ status: "draft" }}
      filters={[{ name: "status", label: "Status", options: STATUS }]}
      beforeSave={(p, prev) => ({ ...p, published_at: p.status === "published" ? prev.published_at || new Date().toISOString() : prev.published_at || null })}
      fields={[
        { name: "title", label: "Titel", required: true, wide: true },
        { name: "excerpt", label: "Korte intro (1 zin)", wide: true },
        { name: "body", label: "Tekst", type: "textarea", wide: true, rows: 14, help: "Een witregel begint een nieuwe alinea." },
        { name: "status", label: "Status", type: "select", options: STATUS },
        { name: "image_url", label: "Link naar afbeelding", type: "url", more: true },
        { name: "country", label: "Land", type: "select", options: COUNTRY_OPTIONS, more: true },
      ]}
      summary={(r) => (<><div className="font-semibold break-words">{r.title} <span className={`badge badge-sm ${r.status === "published" ? "badge-success" : ""}`}>{r.status === "published" ? "Gepubliceerd" : "Concept"}</span></div><div className="text-sm opacity-70 truncate">{[r.published_at && when(r.published_at), r.excerpt || r.body?.slice(0, 100)].filter(Boolean).join(" · ")}</div></>)}
    />
  );
}
