import type { ApplicationDraft, Contract, InterviewFormat, Status } from "./types";

// Domaines qui ne disent rien de l'entreprise : messageries perso et sites d'offres.
const GENERIC_DOMAINS =
  /^(gmail|googlemail|outlook|hotmail|live|yahoo|icloud|orange|free|sfr|laposte|wanadoo|proton|protonmail|indeed|linkedin|welcometothejungle|hellowork|jobteaser|apec|francetravail|pole-emploi|myworkday|myworkdayjobs|smartrecruiters|lever|greenhouse|teamtailor|workable|recruitee|taleo|successfactors|jobvite|notifications?|noreply|no-reply)$/i;

export const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

const STATUS_RULES: [Status, RegExp][] = [
  ["refusee", /malheureusement|pas (?:été )?retenue?|(?:ne pas|pas pu) donner suite|ne correspond pas|nous regrettons|d'autres candidat|autres profils/i],
  ["offre", /promesse d'embauche|proposition (?:d'embauche|de contrat)|heureux de vous (?:proposer|annoncer)|plaisir de vous (?:proposer|annoncer)|bienvenue dans l'équipe/i],
  ["entretien", /entretien|vous rencontrer|échanger avec vous|vos disponibilités|rendez-vous|convocation/i],
  ["envoyee", /bonne réception|bien reçu|accusé de réception|merci (?:pour|de) votre candidature|candidature a bien été/i],
];

export const CONTRACT_RULES: [Contract, RegExp][] = [
  ["Alternance", /alternance|alternant|apprentissage|apprenti/i],
  ["Stage", /\bstages?\b|stagiaire/i],
  ["CDI", /\bCDI\b/],
  ["CDD", /\bCDD\b/],
];

const FORMAT_RULES: [InterviewFormat, RegExp][] = [
  ["Test technique", /test technique|exercice technique|cas pratique|coding/i],
  ["Visio", /teams\.microsoft|meet\.google|zoom\.us|\bteams\b|visio|google meet|\bzoom\b/i],
  ["Téléphone", /téléphon|par appel|vous appeler/i],
  ["Sur place", /nos locaux|nos bureaux|sur place|à l'adresse/i],
];

const pad = (n: number) => String(n).padStart(2, "0");
const first = <T>(rules: [T, RegExp][], text: string) => rules.find(([, re]) => re.test(text))?.[0];

function companyFromDomain(email: string, body: string): string {
  const labels = email.split("@")[1].toLowerCase().split(".");
  const name = labels.length > 2 && /^(co|com)$/.test(labels[labels.length - 2]) ? labels[labels.length - 3] : labels[labels.length - 2];
  if (!name || GENERIC_DOMAINS.test(name)) return "";
  // Le mail écrit souvent le nom avec sa vraie casse (TestData) : on la reprend.
  const written = new RegExp(`(?<![\\w@.À-ÿ])${name.replace(/-/g, "[\\s-]?")}(?![\\wÀ-ÿ]|\\.\\w)`, "i").exec(body);
  if (written) return written[0];
  return name
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

// Première date du texte, avec l'heure si elle la suit. Sans année, on prend la prochaine occurrence.
function findDate(text: string, today: string): { date: string; time: string } | null {
  const written = new RegExp(`(\\d{1,2})(?:er)?\\s+(${MONTHS.join("|")})(?:\\s+(\\d{4}))?`, "i").exec(text);
  const numeric = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/.exec(text);
  const m = [written, numeric].filter(Boolean).sort((a, b) => a!.index - b!.index)[0];
  if (!m) return null;

  const day = Number(m[1]);
  const month = m === written ? MONTHS.indexOf(m[2].toLowerCase()) + 1 : Number(m[2]);
  if (day < 1 || day > 31 || month < 1 || month > 12) return null;
  let year = m[3] ? Number(m[3].length === 2 ? `20${m[3]}` : m[3]) : Number(today.slice(0, 4));
  let date = `${year}-${pad(month)}-${pad(day)}`;
  if (!m[3] && date < today) date = `${++year}-${pad(month)}-${pad(day)}`;

  const after = text.slice(m.index + m[0].length, m.index + m[0].length + 25);
  const t = /\b(\d{1,2})\s*(?:h|:)\s*(\d{2})?/.exec(after);
  const time = t && Number(t[1]) < 24 ? `${pad(Number(t[1]))}:${t[2] ?? "00"}` : "";
  return { date, time };
}

const CITY = "((?:(?:La|Le|Les) )?[A-ZÀ-Ý][a-zà-ÿ']+(?:-(?:(?:sur|sous|en|lès|le|la|les|de)-)?[A-ZÀ-Ý][a-zà-ÿ']+)*)";
const NOT_CITY = /^(Teams|Zoom|Google|Meet|Microsoft|LinkedIn|Indeed|Hellowork|Welcome|Bientôt|Votre|Vos|Nous|Vous|Madame|Monsieur|Bonjour)$/;

// « Lieu : Lyon », « Nantes (44) », « 75009 Paris », ou « à Lyon », « basé à Lyon ».
function findLocation(text: string): string | undefined {
  const patterns = [
    `(?:Lieu|Localisation|Ville)\\s*:\\s*${CITY}`,
    `${CITY} \\(\\d{2,3}\\)`,
    `\\b\\d{5} ${CITY}`,
    `(?:^|\\s)(?:à|dans nos locaux de|nos bureaux de) ${CITY}`,
  ];
  for (const re of patterns) {
    for (const m of text.matchAll(new RegExp(re, "g"))) {
      if (!NOT_CITY.test(m[1])) return m[1];
    }
  }
}

export function extractFromMail(text: string, today: string): Partial<ApplicationDraft> {
  const fiche: Partial<ApplicationDraft> = {};
  const body = text.replace(/’/g, "'");

  const email = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.exec(body)?.[0];
  if (email) fiche.email = email;

  const source = (
    [
      [/indeed\./i, "Indeed"],
      [/hellowork\./i, "Hellowork"],
      [/linkedin\./i, "LinkedIn"],
      [/welcometothejungle\./i, "Welcome to the Jungle"],
    ] as const
  ).find(([re]) => re.test(body))?.[1];
  if (source) fiche.source = source;

  const company =
    (email && companyFromDomain(email, body)) ||
    /(?:chez|au sein (?:de|d'|du)|l'équipe)\s+([A-ZÀ-Ý][\w&-]+(?:\s[A-ZÀ-Ý][\w&-]+)?)/.exec(body)?.[1];
  if (company) fiche.company = company;

  const position = /(?:poste|offre|candidature)\s+(?:de|d'|pour le poste de|au poste de)\s*([^,.\n;:!?()]{3,60}?)(?=\s+(?:chez|au sein|à|au|pour|en (?:alternance|stage|CDI|CDD))\b|[,.\n;:!?()]|$)/i.exec(body)?.[1];
  if (position) fiche.position = position.trim().replace(/^./, (c) => c.toUpperCase());

  const location = findLocation(body);
  if (location) fiche.location = location;

  const contract = first(CONTRACT_RULES, body);
  if (contract) fiche.contract = contract;

  const status = first(STATUS_RULES, body);
  if (status) {
    fiche.status = status;
    if (status === "envoyee") fiche.appliedOn = today;
    else fiche.responseOn = today;
  }

  if (status === "entretien") {
    const when = findDate(body, today);
    if (when?.time) fiche.interviewAt = `${when.date}T${when.time}`;
    const format = first(FORMAT_RULES, body);
    if (format) fiche.interviewFormat = format;
  }

  const urls = body.match(/https?:\/\/[^\s<>"')]+/g) ?? [];
  const offerUrl = urls.find((u) => /job|offre|emploi|career|carriere|recrutement/i.test(u) && !/teams|zoom|meet\./i.test(u));
  if (offerUrl) fiche.offerUrl = offerUrl;

  const contact = /(?:[Cc]ordialement|[Bb]ien à vous|[Bb]onne journée|[Bb]elle journée|[Ss]incères salutations)[,.!]?\s*\n+\s*([A-ZÀ-Ý][a-zà-ÿ'-]+(?:\s[A-ZÀ-Ý][A-Za-zà-ÿ'-]+){1,2})\s*(?:\n|$)/.exec(text)?.[1];
  if (contact) fiche.contactName = contact;

  return fiche;
}
