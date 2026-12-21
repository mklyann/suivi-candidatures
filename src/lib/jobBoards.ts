import { CONTRACT_RULES, MONTHS } from "./extraction";
import { CONTRACTS, type ApplicationDraft, type Contract, type Status } from "./types";

export interface PdfItem {
  str: string;
  x: number;
  y: number;
  page: number;
}

type Found = Partial<ApplicationDraft>;

const pad = (n: number) => String(n).padStart(2, "0");

// L'alternance ou le stage écrits dans l'intitulé passent avant la case Contrat (souvent CDD ou CDI pour une alternance).
const contractOf = (title: string, cell = ""): Contract | undefined =>
  CONTRACT_RULES.slice(0, 2).find(([, re]) => re.test(title))?.[0] ??
  CONTRACTS.find((c) => c === cell.trim().toUpperCase()) ??
  CONTRACT_RULES.find(([, re]) => re.test(title))?.[0];

// « 11 déc. », « 2 décembre 2026 » ou « 17/12/2026 ». Sans année, la date la plus récente qui n'est pas dans le futur.
function parseDay(text: string, today: string): string | null {
  const numeric = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(text);
  if (numeric) return `${numeric[3]}-${pad(Number(numeric[2]))}-${pad(Number(numeric[1]))}`;
  const written = /(\d{1,2})(?:er)?\s+([a-zéû]{3,9})\.?(?:\s+(\d{4}))?/i.exec(text);
  if (!written) return null;
  const word = written[2].toLowerCase();
  const month = MONTHS.findIndex((m) => m.startsWith(word.slice(0, 4)) || (word.length === 3 && m.startsWith(word)));
  if (month < 0) return null;
  const date = `${written[3] ?? today.slice(0, 4)}-${pad(month + 1)}-${pad(Number(written[1]))}`;
  return !written[3] && date > today ? `${Number(today.slice(0, 4)) - 1}${date.slice(4)}` : date;
}

export function toLines(items: PdfItem[]): string[] {
  const lines: string[] = [];
  let last: PdfItem | null = null;
  for (const item of items) {
    if (last && last.page === item.page && Math.abs(item.y - last.y) <= 2) lines[lines.length - 1] += ` ${item.str}`;
    else lines.push(item.str);
    last = item;
  }
  return lines.map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
}

// Page « Mes emplois > Candidatures » d'Indeed imprimée en PDF : chaque carte finit par « Mettre à jour le statut ».
function parseIndeed(lines: string[], today: string): Found[] {
  const found: Found[] = [];
  let block: string[] = [];
  for (const line of lines) {
    if (!/^Mettre à jour le statut/i.test(line)) {
      block.push(line);
      continue;
    }
    const sentLine = block.find((l) => /^Candidature envoyée sur Indeed/i.test(l));
    const statusLine = block.find((l) => /^(Candidature (envoyée|consultée)|Non retenue|Entretien|Offre reçue)/i.test(l) && l !== sentLine) ?? "";
    // En-têtes et pieds de page d'impression, mentions d'Indeed : rien à garder.
    const rest = block
      .slice(statusLine ? block.indexOf(statusLine) + 1 : 0)
      .filter((l) => l !== sentLine && !/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}|^https?:|expirée|répond généralement|^Candidature (envoyée|consultée)$|Vous rencontrez un problème|^Hiring Lab$|^Guide Carrières$/i.test(l));
    block = [];
    if (!sentLine || rest.length < 3) continue;

    const position = rest.slice(0, -2).join(" ");
    const status: Status = /non retenue/i.test(statusLine)
      ? "refusee"
      : /entretien/i.test(statusLine)
        ? "entretien"
        : /offre/i.test(statusLine)
          ? "offre"
          : "envoyee";
    const app: Found = { position, company: rest[rest.length - 2], location: rest[rest.length - 1], status, source: "Indeed" };
    const appliedOn = parseDay(sentLine.replace(/^Candidature envoyée sur Indeed/i, ""), today);
    if (appliedOn) app.appliedOn = appliedOn;
    const contract = contractOf(position);
    if (contract) app.contract = contract;
    found.push(app);
  }
  return found;
}

// Export Hellowork : tableau Date / Intitulé / Entreprise / Contrat / Canal / ID offre, cellules sur plusieurs lignes.
function parseHellowork(items: PdfItem[]): Found[] {
  const found: Found[] = [];
  for (const page of new Set(items.map((i) => i.page))) {
    const onPage = items.filter((i) => i.page === page);
    const cols = [/^DATE$/, /^INTITULÉ/, /^ENTREPRISE$/, /^CONTRAT$/, /^CANAL$/, /^ID OFFRE$/].map((re) => onPage.find((i) => re.test(i.str.trim())));
    if (cols.some((c) => !c)) continue;
    const xs = cols.map((c) => c!.x);
    const headerBottom = Math.min(...onPage.filter((i) => Math.abs(i.y - cols[0]!.y) <= 12).map((i) => i.y));
    const dates = onPage.filter((i) => Math.abs(i.x - xs[0]) < 5 && /^\d{2}\/\d{2}\/\d{4}$/.test(i.str.trim()));
    // Le texte des cellules est centré verticalement : une ligne s'étend à mi-chemin des dates voisines.
    const centers = dates.map((d) => d.y - 6);
    dates.forEach((d, n) => {
      const top = n === 0 ? headerBottom - 2 : (centers[n - 1] + centers[n]) / 2;
      const bottom = n === dates.length - 1 ? 2 * centers[n] - top : (centers[n] + centers[n + 1]) / 2;
      const cell = (col: number) =>
        onPage
          .filter((i) => i.y < top && i.y > bottom && i.x >= xs[col] - 5 && (col === xs.length - 1 || i.x < xs[col + 1] - 5))
          .map((i) => i.str.trim())
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
      const [position, company, contractCell, id] = [1, 2, 3, 5].map(cell);
      if (!position || !company) return;
      const app: Found = { position, company, appliedOn: parseDay(d.str, "")!, status: "envoyee", source: "Hellowork" };
      const contract = contractOf(position, contractCell);
      if (contract) app.contract = contract;
      if (/^\d+$/.test(id)) app.offerUrl = `https://www.hellowork.com/fr-fr/emplois/${id}.html`;
      found.push(app);
    });
  }
  return found;
}

export function parseJobBoard(items: PdfItem[], today: string): Found[] {
  const hellowork = parseHellowork(items);
  return hellowork.length ? hellowork : parseIndeed(toLines(items), today);
}

export async function pdfItems(file: File): Promise<PdfItem[]> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const items: PdfItem[] = [];
  for (let page = 1; page <= pdf.numPages; page++) {
    for (const item of (await (await pdf.getPage(page)).getTextContent()).items) {
      if ("str" in item && item.str.trim()) items.push({ str: item.str, x: item.transform[4], y: item.transform[5], page });
    }
  }
  return items;
}
