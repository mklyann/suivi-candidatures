import { describe, expect, it } from "vitest";
import { toDraft } from "./extraire";

describe("toDraft", () => {
  it("garde les champs valides et écarte les vides", () => {
    expect(
      toDraft({
        company: " Nexadata ",
        position: "Développeur full-stack",
        contract: "Alternance",
        status: "entretien",
        interviewAt: "2027-01-12T14:00",
        interviewFormat: "Visio",
        email: "rh@nexadata.fr",
        location: "",
      }),
    ).toEqual({
      company: "Nexadata",
      position: "Développeur full-stack",
      contract: "Alternance",
      status: "entretien",
      interviewAt: "2027-01-12T14:00",
      interviewFormat: "Visio",
      email: "rh@nexadata.fr",
    });
  });

  it("rejette les valeurs hors format", () => {
    expect(
      toDraft({
        company: "Acme",
        contract: "Freelance",
        status: "accepté",
        appliedOn: "12/01/2027",
        email: "pas un mail",
        offerUrl: "javascript:alert(1)",
        interviewFormat: "Café",
      }),
    ).toEqual({ company: "Acme" });
  });
});
