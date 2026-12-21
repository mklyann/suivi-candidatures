import { describe, expect, it } from "vitest";
import { computeStats, needsFollowUp, upcomingInterviews, weeklyActivity } from "./insights";
import { Application, emptyDraft } from "./types";

const now = new Date("2026-12-03T12:00:00");

function app(overrides: Partial<Application>): Application {
  return {
    ...emptyDraft(),
    id: Math.random().toString(36),
    company: "Acme",
    position: "Dev",
    createdAt: "",
    updatedAt: "",
    ...overrides,
  };
}

describe("needsFollowUp", () => {
  it("signale une candidature envoyée sans réponse depuis 10 jours", () => {
    expect(needsFollowUp(app({ status: "envoyee", appliedOn: "2026-11-23" }), now)).toBe(true);
  });

  it("ignore une candidature récente", () => {
    expect(needsFollowUp(app({ status: "envoyee", appliedOn: "2026-11-28" }), now)).toBe(false);
  });

  it("ignore une candidature qui a déjà eu une réponse", () => {
    expect(needsFollowUp(app({ status: "refusee", appliedOn: "2026-10-01" }), now)).toBe(false);
  });
});

describe("computeStats", () => {
  const apps = [
    app({ status: "a_envoyer", appliedOn: "", contract: "CDI" }),
    app({ status: "envoyee", appliedOn: "2026-11-01" }),
    app({ status: "entretien", appliedOn: "2026-11-01", responseOn: "2026-11-07" }),
    app({ status: "refusee", appliedOn: "2026-11-01", responseOn: "2026-11-11", contract: "Stage" }),
  ];
  const stats = computeStats(apps, now);

  it("ne compte pas les brouillons comme envoyés", () => {
    expect(stats.total).toBe(4);
    expect(stats.sent).toBe(3);
  });

  it("compte les réponses par canal, sans les brouillons", () => {
    const withSource = computeStats([...apps.slice(0, 3).map((a) => ({ ...a, source: "LinkedIn" as const })), apps[3]], now);
    expect(withSource.byChannel).toEqual([
      { channel: "LinkedIn", sent: 2, answered: 1 },
      { channel: "Non renseignée", sent: 1, answered: 1 },
    ]);
    expect([stats.answered, stats.interviewed, stats.timedResponses]).toEqual([2, 1, 2]);
  });

  it("calcule les taux sur les candidatures envoyées", () => {
    expect(stats.responseRate).toBeCloseTo(2 / 3);
    expect(stats.interviewRate).toBeCloseTo(1 / 3);
  });

  it("calcule le délai moyen de réponse", () => {
    expect(stats.averageResponseDays).toBe(8);
  });

  it("répartit par type de contrat", () => {
    expect(stats.byContract).toEqual({ Alternance: 2, Stage: 1, CDI: 1, CDD: 0 });
  });

  it("gère une liste vide", () => {
    const empty = computeStats([], now);
    expect(empty.responseRate).toBe(0);
    expect(empty.averageResponseDays).toBeNull();
  });
});

describe("upcomingInterviews", () => {
  it("garde les entretiens à venir, triés par date", () => {
    const list = upcomingInterviews(
      [
        app({ company: "B", interviewAt: "2026-12-10T10:00" }),
        app({ company: "Passé", interviewAt: "2026-11-20T10:00" }),
        app({ company: "A", interviewAt: "2026-12-05T09:00" }),
        app({ company: "Aucun" }),
      ],
      now,
    );
    expect(list.map((a) => a.company)).toEqual(["A", "B"]);
  });
});

describe("weeklyActivity", () => {
  it("regroupe les candidatures par semaine", () => {
    const weeks = weeklyActivity(
      [app({ appliedOn: "2026-12-01" }), app({ appliedOn: "2026-12-02" }), app({ appliedOn: "2026-11-25" })],
      3,
      now,
    );
    expect(weeks.map((w) => w.count)).toEqual([0, 1, 2]);
  });
});
