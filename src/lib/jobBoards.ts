import { CONTRACT_RULES, MONTHS } from "./extraction";
import type { ApplicationDraft, Status } from "./types";

// Ligne qui date l'envoi : « Postulé le 12 déc. 2026 », « Candidature envoyée le 12/12/2026 », « Postulé il y a 3 jours ».
const ANCHOR = /(postulée?|candidature envoyée|candidaté|envoyée|date de candidature|applied)(?![a-z])/i;
const NOISE = /^(voir|retirer|archiver|supprimer|mettre à jour|relancer|page \d|https?:|www\.|mes candidatures|mes emplois|candidatures|indeed|hellowork|offre expirée|vue par|consultée|nouveau\b|\d+\s*(\/|sur)\s*\d+$)|€|par an\b|par mois\b/i;
const STATUS_RULES: [Status, RegExp][] = [
  ["refusee", /non retenue?|pas retenue?|refusée?|pas été retenue|candidature déclinée|not selected/i],
  ["offre", /offre reçue|proposition/i],
  ["entretien", /entretien|interview/i],
];

const pad = (n: number) => String(n).padStart(2, "0");

function parseDay(text: string, today: string): string | null {
  const ago = /il y a (\d+)\s*(jour|semaine|mois)/i.exec(text);
  if (ago) {
    const d = new Date(`${today}T12:00:00`);
    const n = Number(ago[1]);
    if (ago[2].startsWith("jour")) d.setDate(d.getDate() - n);
    else if (ago[2].startsWith("semaine")) d.setDate(d.getDate() - 7 * n);
    else d.setMonth(d.getMonth() - n);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  if (/aujourd'hui/i.test(text)) return today;

  const numeric = /(\d{1,2})\/(\d{1,2})\/(\d{2,4})/.exec(text);
  if (numeric) {
    const y = numeric[3].length === 2 ? `20${numeric[3]}` : numeric[3];
    return `${y}-${pad(Number(numeric[2]))}-${pad(Number(numeric[1]))}`;
  }
  const written = /(\d{1,2})(?:er)?\s+([a-zéû]{3,9})\.?\s*(\d{4})?/i.exec(text);
  if (written) {
    const word = written[2].toLowerCase();
    const month = MONTHS.findIndex((m) => m.startsWith(word.slice(0, 3)) && (word.length < 4 || m.startsWith(word.slice(0, 4))));
    if (month >= 0) {
      let date = `${written[3] ?? today.slice(0, 4)}-${pad(month + 1)}-${pad(Number(written[1]))}`;
      if (!written[3] && date > today) date = `${Number(today.slice(0, 4)) - 1}${date.slice(4)}`;
      return date;
    }
  }
  return null;
}

/**
 * Lit le texte d'une page « Mes candidatures » (Indeed, Hellowork...) enregistrée en PDF.
 * Chaque candidature finit par sa ligne de date d'envoi ; les lignes au-dessus donnent poste, entreprise et ville.
 */
export function parseJobBoardText(text: string, today: string): Partial<ApplicationDraft>[] {
  const lines = text.replace(/’/g, "'").split("\n").map((l) => l.trim()).filter(Boolean);
  const found: Partial<ApplicationDraft>[] = [];
  let block: string[] = [];

  for (const line of lines) {
    const appliedOn = ANCHOR.test(line) ? parseDay(line, today) : null;
    if (!appliedOn) {
      block.push(line);
      continue;
    }
    const all = [...block, line].join("\n");
    const fields = block.filter((l) => !NOISE.test(l) && !ANCHOR.test(l) && !STATUS_RULES.some(([, re]) => re.test(l)) && !/^(en )?(alternance|stage|cdi|cdd)$/i.test(l));
    block = [];
    if (fields.length < 2) continue;

    const [position, company, place] = fields.slice(-3).length === 3 ? fields.slice(-3) : [...fields.slice(-2), ""];
    const status = STATUS_RULES.find(([, re]) => re.test(all))?.[0] ?? "envoyee";
    const app: Partial<ApplicationDraft> = { position, company, appliedOn, status };
    const location = place.split(/\s+[-·•|]\s+/)[0];
    if (location && location.length <= 40) app.location = location;
    const contract = CONTRACT_RULES.find(([, re]) => re.test(all))?.[0];
    if (contract) app.contract = contract;
    found.push(app);
  }
  return found;
}

export async function pdfToText(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  let text = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const content = await (await pdf.getPage(i)).getTextContent();
    let lastY: number | null = null;
    for (const item of content.items) {
      if (!("str" in item)) continue;
      const y = item.transform[5];
      if (lastY !== null && Math.abs(y - lastY) > 2) text += "\n";
      else if (text && !text.endsWith("\n") && !text.endsWith(" ")) text += " ";
      text += item.str;
      lastY = y;
    }
    text += "\n";
  }
  return text;
}
