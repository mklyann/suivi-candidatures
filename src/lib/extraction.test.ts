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

  it("garde la casse du nom d'entreprise écrite dans le mail", () => {
    const mail = "De : rh@testdata.fr\nMerci pour votre candidature chez TestData.";
    expect(extractFromMail(mail, today).company).toBe("TestData");
    expect(extractFromMail("De : rh@testdata.fr\nMerci.", today).company).toBe("Testdata");
  });

  it("reconnaît un refus et ignore les domaines de sites d'offres", () => {
    const fiche = extractFromMail(
      "noreply@welcometothejungle.com\nMalheureusement, nous ne pouvons pas donner suite à votre candidature chez Doctolib pour le stage.",
      today,
    );
    expect(fiche).toMatchObject({ company: "Doctolib", status: "refusee", contract: "Stage", responseOn: today });
  });

  it("trouve la ville sous ses formes courantes", () => {
    expect(extractFromMail("Nous vous attendons dans nos locaux à Lyon pour un entretien.", today).location).toBe("Lyon");
    expect(extractFromMail("Lieu : Boulogne-Billancourt", today).location).toBe("Boulogne-Billancourt");
    expect(extractFromMail("Poste basé à Nantes (44), en visio sur Teams à Paris", today).location).toBe("Nantes");
    expect(extractFromMail("Adresse : 12 rue Lafayette, 75009 Paris", today).location).toBe("Paris");
    expect(extractFromMail("Entretien sur Teams à 14h", today).location).toBeUndefined();
    expect(extractFromMail("Alternance à Neuilly-sur-Seine en CDI", today).location).toBe("Neuilly-sur-Seine");
    expect(extractFromMail("Rendez-vous à La Défense demain", today).location).toBe("La Défense");
  });

  it("reconnaît un accusé de réception et ne devine rien sans indice", () => {
    expect(extractFromMail("Nous avons bien reçu votre candidature.", today)).toEqual({ status: "envoyee", appliedOn: today });
    expect(extractFromMail("Bonjour, à bientôt.", today)).toEqual({});
  });
});
