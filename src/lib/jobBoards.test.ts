import { describe, expect, it } from "vitest";
import { parseJobBoardText } from "./jobBoards";

const today = "2026-12-21";

describe("parseJobBoardText", () => {
  it("lit une liste Indeed", () => {
    const text = `Mes emplois
Candidatures
Développeur web H/F
Capgemini
Lyon (69)
Postulé le 12 déc. 2026
Data analyst en alternance
Banque Horizon
Paris (75) - Alternance
Non retenue
Postulé il y a 3 jours
Page 1 / 2`;
    expect(parseJobBoardText(text, today)).toEqual([
      { position: "Développeur web H/F", company: "Capgemini", location: "Lyon (69)", appliedOn: "2026-12-12", status: "envoyee" },
      {
        position: "Data analyst en alternance",
        company: "Banque Horizon",
        location: "Paris (75)",
        appliedOn: "2026-12-18",
        status: "refusee",
        contract: "Alternance",
      },
    ]);
  });

  it("lit une liste Hellowork sans ville et avec une date numérique", () => {
    const text = `Mes candidatures
Vue par le recruteur
Technicien support
Doctolib
Candidature envoyée le 02/11/2026
Voir l'offre`;
    expect(parseJobBoardText(text, today)).toEqual([
      { position: "Technicien support", company: "Doctolib", appliedOn: "2026-11-02", status: "envoyee" },
    ]);
  });

  it("ignore un texte sans candidatures", () => {
    expect(parseJobBoardText("Bonjour\nRien ici", today)).toEqual([]);
  });
});
