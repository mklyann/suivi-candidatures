import { describe, expect, it } from "vitest";
import { parseJobBoard, type PdfItem } from "./jobBoards";

const today = "2026-12-21";
const asLines = (text: string): PdfItem[] => text.split("\n").map((str, n) => ({ str, x: 40, y: 800 - n * 12, page: 1 }));

describe("parseJobBoard", () => {
  it("lit la page Candidatures d'Indeed, même coupée par un saut de page", () => {
    const text = `Mes emplois
Candidature consultée
Agent d'accueil H/F – CDD – Débutants
acceptés
Candidature envoyée sur Indeed 11 déc.
Nova Services
Roissy-en-France (95)
Mettre à jour le statut
Non retenue par l'employeur
Vendeur polyvalent H/F
Candidature envoyée sur Indeed 18 nov.
Offre d'emploi fermée ou expirée sur Indeed
Cet employeur répond généralement dans un délai de 1 jour.
Boulangerie Martin
Paris (75)
Mettre à jour le statut
Candidature envoyée
Stage ou alternance - Développeur web
Studio Lumen
21/12/2026 12:37 Mes emplois | Indeed
https://myjobs.indeed.com/applied?co=FR&hl=fr 3/11
Guide Carrières
Candidature envoyée sur Indeed 6 juil.
Lyon (69)
Mettre à jour le statut
Parcourir les emplois`;
    expect(parseJobBoard(asLines(text), today)).toEqual([
      { position: "Agent d'accueil H/F – CDD – Débutants acceptés", company: "Nova Services", location: "Roissy-en-France (95)", status: "envoyee", appliedOn: "2026-12-11", contract: "CDD", source: "Indeed" },
      { position: "Vendeur polyvalent H/F", company: "Boulangerie Martin", location: "Paris (75)", status: "refusee", appliedOn: "2026-11-18", source: "Indeed" },
      { position: "Stage ou alternance - Développeur web", company: "Studio Lumen", location: "Lyon (69)", status: "envoyee", appliedOn: "2026-07-06", contract: "Alternance", source: "Indeed" },
    ]);
  });

  it("lit le tableau exporté par Hellowork, cellules sur plusieurs lignes", () => {
    const cell = (str: string, x: number, y: number): PdfItem => ({ str, x, y, page: 1 });
    const items = [
      cell("DATE", 46, 745), cell("INTITULÉ DU", 116, 751), cell("POSTE", 116, 740), cell("ENTREPRISE", 223, 745),
      cell("CONTRAT", 320, 745), cell("CANAL", 384, 745), cell("ID OFFRE", 505, 745),
      cell("17/12/2026", 46, 710), cell("23:24", 46, 697), cell("Vendeur en", 116, 711), cell("Alternance H/F", 116, 697),
      cell("Maison", 223, 711), cell("Lambert", 223, 697), cell("CDD", 326, 705), cell("Candidature via", 384, 711), cell("86062327", 505, 704),
      cell("02/12/2026", 46, 667), cell("23:24", 46, 654), cell("Employé", 116, 675), cell("Commercial", 116, 661), cell("H/F", 116, 647),
      cell("Nexadata", 223, 661), cell("CDI", 326, 662), cell("82197374", 505, 661),
      cell("Total : 2 candidatures", 451, 600),
    ];
    expect(parseJobBoard(items, today)).toEqual([
      { position: "Vendeur en Alternance H/F", company: "Maison Lambert", appliedOn: "2026-12-17", status: "envoyee", contract: "Alternance", offerUrl: "https://www.hellowork.com/fr-fr/emplois/86062327.html", source: "Hellowork" },
      { position: "Employé Commercial H/F", company: "Nexadata", appliedOn: "2026-12-02", status: "envoyee", contract: "CDI", offerUrl: "https://www.hellowork.com/fr-fr/emplois/82197374.html", source: "Hellowork" },
    ]);
  });

  it("ne trouve rien dans un autre PDF", () => {
    expect(parseJobBoard(asLines("Facture\nTotal 12 €"), today)).toEqual([]);
  });
});
