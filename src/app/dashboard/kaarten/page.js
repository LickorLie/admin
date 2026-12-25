"use client";
import CrudPage from "../../components/CrudPage";
import { LEVELS, THEMES, TYPES, nameOf } from "../../utils/labels";

const WHO = [["any", "Iedereen"], ["male", "Man"], ["female", "Vrouw"]];
export default function Cards() {
  return (
    <CrudPage
      table="questions" title="Spelkaarten" noun="Kaart"
      intro="Alle vragen en opdrachten in het spel. Wijzigingen staan meteen in de app."
      defaults={{ theme: "friends", level: "Sweet", type: "truth", voor_speler: "any", voor_partner: "any", timer: 30 }}
      filters={[{ name: "theme", label: "Editie", options: THEMES }, { name: "level", label: "Niveau", options: LEVELS }, { name: "type", label: "Soort", options: TYPES }]}
      beforeSave={(p) => ({ ...p, timer: p.type === "dare" ? p.timer || 30 : 1, requirespartner: p.requirespartner || (p.type === "dare" && /\[partner\]/i.test(p.question)) })}
      fields={[
        { name: "question", label: "Tekst op de kaart (Engels)", type: "textarea", required: true, wide: true, rows: 3, help: "Typ [partner] waar de naam van een medespeler moet komen." },
        { name: "theme", label: "Editie", type: "select", options: THEMES },
        { name: "level", label: "Niveau", type: "select", options: LEVELS },
        { name: "type", label: "Soort", type: "select", options: TYPES },
        { name: "timer", label: "Tijd in seconden (alleen bij Dare)", type: "number" },
        { name: "requirespartner", label: "Medespeler nodig", type: "checkbox", wide: true },
        { name: "voor_speler", label: "Voor welke speler", type: "select", options: WHO, more: true },
        { name: "voor_partner", label: "Met welke medespeler", type: "select", options: WHO, more: true },
      ]}
      summary={(r) => (
        <>
          <div className="break-words">{r.question || "(leeg)"}</div>
          <div className="text-sm opacity-70 mt-1">{[nameOf(THEMES, r.theme), nameOf(LEVELS, r.level), nameOf(TYPES, r.type), r.type === "dare" && r.timer > 1 && `${r.timer} sec`, r.requirespartner && "medespeler nodig"].filter(Boolean).join(" · ")}</div>
        </>
      )}
    />
  );
}
