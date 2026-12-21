import { todayIso } from "./dates";

export const CONTRACTS = ["Alternance", "Stage", "CDI", "CDD"] as const;
export type Contract = (typeof CONTRACTS)[number];

export const STATUSES = ["a_envoyer", "envoyee", "entretien", "offre", "refusee"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<Status, string> = {
  a_envoyer: "À envoyer",
  envoyee: "Envoyée",
  entretien: "Entretien",
  offre: "Offre reçue",
  refusee: "Refusée",
};

export const SOURCES = ["LinkedIn", "Indeed", "Hellowork", "Welcome to the Jungle", "Site de l'entreprise", "Candidature spontanée", "Autre"] as const;
export type Source = (typeof SOURCES)[number];

export const INTERVIEW_FORMATS = ["Téléphone", "Visio", "Sur place", "Test technique"] as const;
export type InterviewFormat = (typeof INTERVIEW_FORMATS)[number];

export interface Application {
  id: string;
  company: string;
  position: string;
  contract: Contract;
  location: string;
  email: string;
  contactName: string;
  offerUrl: string;
  source: Source | "";
  appliedOn: string;
  status: Status;
  responseOn: string;
  interviewAt: string;
  interviewFormat: InterviewFormat | "";
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type ApplicationDraft = Omit<Application, "id" | "createdAt" | "updatedAt">;

export function emptyDraft(): ApplicationDraft {
  return {
    company: "",
    position: "",
    contract: "Alternance",
    location: "",
    email: "",
    contactName: "",
    offerUrl: "",
    source: "",
    appliedOn: todayIso(),
    status: "envoyee",
    responseOn: "",
    interviewAt: "",
    interviewFormat: "",
    notes: "",
  };
}
