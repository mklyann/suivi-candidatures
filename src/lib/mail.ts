import { Application } from "./types";
import { formatDate } from "./dates";

export function followUpMailto(app: Application, senderName = ""): string {
  const subject = `Suivi de ma candidature : ${app.position}`;
  const greeting = app.contactName ? `Bonjour ${app.contactName},` : "Bonjour,";
  const body = [
    greeting,
    "",
    `Je me permets de revenir vers vous concernant ma candidature au poste de ${app.position} (${app.contract.toLowerCase()}) chez ${app.company}, envoyée le ${formatDate(app.appliedOn)}.`,
    "",
    "Ce poste m'intéresse toujours beaucoup et je reste disponible pour un échange à votre convenance.",
    "",
    "Bien cordialement,",
    senderName,
  ].join("\n");

  return `mailto:${encodeURIComponent(app.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
