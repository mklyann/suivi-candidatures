import { describe, expect, it } from "vitest";
import { parseApplications } from "./storage";

describe("parseApplications", () => {
  it("écarte les entrées invalides", () => {
    const raw = JSON.stringify([
      { id: "1", company: "A", position: "Dev", contract: "CDI", status: "envoyee" },
      { id: "2", company: "B", position: "Dev", contract: "Freelance", status: "envoyee" },
      "texte",
    ]);
    expect(parseApplications(raw).map((a) => a.id)).toEqual(["1"]);
  });

  it("refuse un fichier qui n'est pas une liste", () => {
    expect(() => parseApplications('{"a":1}')).toThrow();
  });
});
