import { Application, CONTRACTS, STATUSES } from "./types";

const KEY = "suivi-candidatures:v1";

export function loadApplications(): Application[] | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? parseApplications(raw) : null;
  } catch {
    return null;
  }
}

export function saveApplications(apps: Application[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(apps));
  } catch {
    return;
  }
}

export function parseApplications(raw: string): Application[] {
  const data = JSON.parse(raw);
  if (!Array.isArray(data)) throw new Error("Le fichier ne contient pas de liste de candidatures.");
  // Les sauvegardes d'avant le champ source n'en ont pas.
  return data.filter(isApplication).map((a) => ({ ...a, source: a.source ?? "" }));
}

function isApplication(value: unknown): value is Application {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.company === "string" &&
    typeof v.position === "string" &&
    CONTRACTS.includes(v.contract as never) &&
    STATUSES.includes(v.status as never)
  );
}

export function newId(): string {
  return crypto.randomUUID();
}
