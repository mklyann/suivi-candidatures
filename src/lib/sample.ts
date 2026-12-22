import { Application, ApplicationDraft } from "./types";
import { newId } from "./storage";

function daysFromNow(days: number, hour?: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, "0");
  const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return hour === undefined ? date : `${date}T${pad(hour)}:00`;
}

const drafts: ApplicationDraft[] = [
  {
    company: "Nexadata",
    source: "LinkedIn",
    position: "Développeur full-stack",
    contract: "Alternance",
    location: "Paris",
    email: "recrutement@nexadata.fr",
    contactName: "Mme Laurent",
    offerUrl: "",
    appliedOn: daysFromNow(-18),
    status: "entretien",
    responseOn: daysFromNow(-9),
    interviewAt: daysFromNow(3, 14),
    interviewFormat: "Visio",
    notes: "Stack React / Node. Préparer une démo du portfolio.",
  },
  {
    company: "Banque Horizon",
    source: "Indeed",
    position: "Data analyst",
    contract: "Alternance",
    location: "La Défense",
    email: "talents@banque-horizon.fr",
    contactName: "",
    offerUrl: "",
    appliedOn: daysFromNow(-14),
    status: "envoyee",
    responseOn: "",
    interviewAt: "",
    interviewFormat: "",
    notes: "Candidature via le site carrière.",
  },
  {
    company: "Studio Lumen",
    source: "Indeed",
    position: "Développeur front-end",
    contract: "Stage",
    location: "Lyon",
    email: "jobs@studiolumen.io",
    contactName: "Karim",
    offerUrl: "",
    appliedOn: daysFromNow(-25),
    status: "refusee",
    responseOn: daysFromNow(-12),
    interviewAt: "",
    interviewFormat: "",
    notes: "Profil plus senior recherché.",
  },
  {
    company: "Transitio",
    source: "LinkedIn",
    position: "Ingénieur logiciel junior",
    contract: "CDI",
    location: "Nantes",
    email: "rh@transitio.com",
    contactName: "",
    offerUrl: "",
    appliedOn: daysFromNow(-5),
    status: "envoyee",
    responseOn: "",
    interviewAt: "",
    interviewFormat: "",
    notes: "",
  },
  {
    company: "Optima Conseil",
    source: "Site de l'entreprise",
    position: "Développeur Python",
    contract: "Alternance",
    location: "Paris",
    email: "contact@optima-conseil.fr",
    contactName: "M. Bernard",
    offerUrl: "",
    appliedOn: daysFromNow(-30),
    status: "offre",
    responseOn: daysFromNow(-20),
    interviewAt: daysFromNow(-15, 10),
    interviewFormat: "Sur place",
    notes: "Réponse attendue avant la fin du mois.",
  },
  {
    company: "GreenGrid",
    source: "Hellowork",
    position: "Assistant chef de projet IT",
    contract: "CDD",
    location: "Bordeaux",
    email: "",
    contactName: "",
    offerUrl: "",
    appliedOn: "",
    status: "a_envoyer",
    responseOn: "",
    interviewAt: "",
    interviewFormat: "",
    notes: "Adapter la lettre de motivation.",
  },
];

const key = (a: { company: string; position: string }) => `${a.company}|${a.position}`;
const byKey = new Map(drafts.map((d) => [key(d), d]));

export const isSample = (a: Application) => byKey.has(key(a));

// Les exemples enregistrés avant l'ajout du champ source n'en ont pas.
export const withSampleSource = (a: Application): Application =>
  a.source ? a : { ...a, source: byKey.get(key(a))?.source ?? "" };

export function sampleApplications(): Application[] {
  const now = new Date().toISOString();
  return drafts.map((d) => ({ ...d, id: newId(), createdAt: now, updatedAt: now }));
}
