import { describe, expect, it } from "vitest";
import { toCsv } from "./csv";
import { emptyDraft } from "./types";

describe("toCsv", () => {
  it("produit un en-tête et échappe les cellules spéciales", () => {
    const csv = toCsv([
      {
        ...emptyDraft(),
        id: "1",
        company: 'Studio "Lumen"',
        position: "Dev; front",
        status: "entretien",
        createdAt: "",
        updatedAt: "",
      },
    ]);
    const [header, row] = csv.replace("﻿", "").split("\r\n");
    expect(header.startsWith("Entreprise;Poste;Contrat")).toBe(true);
    expect(row).toContain('"Studio ""Lumen"""');
    expect(row).toContain('"Dev; front"');
    expect(row).toContain("Entretien");
  });
});
