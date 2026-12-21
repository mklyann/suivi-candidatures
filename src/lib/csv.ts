import { Application, STATUS_LABELS } from "./types";

const COLUMNS: [keyof Application, string][] = [
  ["company", "Entreprise"],
  ["position", "Poste"],
  ["contract", "Contrat"],
  ["location", "Ville"],
  ["status", "Statut"],
  ["appliedOn", "Date de candidature"],
  ["responseOn", "Date de réponse"],
  ["interviewAt", "Entretien"],
  ["interviewFormat", "Format d'entretien"],
  ["contactName", "Contact"],
  ["email", "Email"],
  ["offerUrl", "Offre"],
  ["source", "Source"],
  ["notes", "Notes"],
];

function escape(value: string): string {
  return /[";\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function toCsv(apps: Application[]): string {
  const header = COLUMNS.map(([, label]) => label).join(";");
  const rows = apps.map((app) =>
    COLUMNS.map(([key]) => {
      const raw = key === "status" ? STATUS_LABELS[app.status] : String(app[key] ?? "");
      return escape(raw);
    }).join(";"),
  );
  return "﻿" + [header, ...rows].join("\r\n");
}
