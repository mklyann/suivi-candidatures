import { useEffect, useState } from "react";
import { Application, ApplicationDraft, Status } from "./lib/types";
import { loadApplications, newId, saveApplications } from "./lib/storage";
import { sampleApplications, withSampleSource } from "./lib/sample";
import { todayIso as today } from "./lib/dates";

export function useApplications() {
  const [apps, setApps] = useState<Application[]>(
    () => loadApplications()?.map(withSampleSource) ?? sampleApplications(),
  );

  useEffect(() => saveApplications(apps), [apps]);

  function add(draft: ApplicationDraft) {
    const now = new Date().toISOString();
    setApps((list) => [{ ...draft, id: newId(), createdAt: now, updatedAt: now }, ...list]);
  }

  function update(id: string, draft: ApplicationDraft) {
    setApps((list) =>
      list.map((a) => (a.id === id ? { ...a, ...draft, updatedAt: new Date().toISOString() } : a)),
    );
  }

  function move(id: string, status: Status) {
    setApps((list) =>
      list.map((a) => {
        if (a.id !== id || a.status === status) return a;
        const answered = status === "entretien" || status === "offre" || status === "refusee";
        return {
          ...a,
          status,
          appliedOn: status !== "a_envoyer" && !a.appliedOn ? today() : a.appliedOn,
          responseOn: answered && !a.responseOn ? today() : a.responseOn,
          updatedAt: new Date().toISOString(),
        };
      }),
    );
  }

  function remove(id: string) {
    setApps((list) => list.filter((a) => a.id !== id));
  }

  return { apps, setApps, add, update, move, remove };
}
