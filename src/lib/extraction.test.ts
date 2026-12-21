import { describe, expect, it } from "vitest";
import { extractFromMail } from "./extraction";

const today = "2026-12-21";

describe("extractFromMail", () => {
  it("lit une convocation à un entretien", () => {
    const mail = `De : Claire Martin <claire.martin@lumiere-data.fr>
Objet : Votre candidature au poste de Développeur web en alternance

Bonjour,
Suite à votre candidature, nous souhaiterions vous rencontrer lors d'un entretien le 12 janvier à 14h30 sur Teams.

Cordialement,
Claire Martin`;
    expect(extractFromMail(mail, today)).toEqual({
      email: "claire.martin@lumiere-data.fr",
      company: "Lumiere Data",
      position: "Développeur web",
      contract: "Alternance",
      status: "entretien",
      responseOn: today,
      interviewAt: "2027-01-12T14:30",
      interviewFormat: "Visio",
      contactName: "Claire Martin",
    });
  });

  it("reconnaît un refus et ignore les domaines de sites d'offres", () => {
    const fiche = extractFromMail(
      "noreply@welcometothejungle.com\nMalheureusement, nous ne pouvons pas donner suite à votre candidature chez Doctolib pour le stage.",
      today,
    );
    expect(fiche).toMatchObject({ company: "Doctolib", status: "refusee", contract: "Stage", responseOn: today });
  });

  it("reconnaît un accusé de réception et ne devine rien sans indice", () => {
    expect(extractFromMail("Nous avons bien reçu votre candidature.", today)).toEqual({ status: "envoyee", appliedOn: today });
    expect(extractFromMail("Bonjour, à bientôt.", today)).toEqual({});
  });
});
