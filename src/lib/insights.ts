import { Application, Contract, CONTRACTS, Status, STATUSES } from "./types";
import { daysBetween, parseDate } from "./dates";

export const FOLLOW_UP_AFTER_DAYS = 10;

export function needsFollowUp(app: Application, now = new Date()): boolean {
  if (app.status !== "envoyee" || !app.appliedOn) return false;
  return daysBetween(app.appliedOn, now) >= FOLLOW_UP_AFTER_DAYS;
}

export function upcomingInterviews(apps: Application[], now = new Date()): Application[] {
  return apps
    .filter((a) => a.interviewAt && new Date(a.interviewAt) >= startOfDay(now))
    .sort((a, b) => a.interviewAt.localeCompare(b.interviewAt));
}

export interface Stats {
  total: number;
  sent: number;
  answered: number;
  interviewed: number;
  responseRate: number;
  interviewRate: number;
  byStatus: Record<Status, number>;
  byContract: Record<Contract, number>;
  averageResponseDays: number | null;
  timedResponses: number;
  byChannel: { channel: string; sent: number; answered: number }[];
  followUps: number;
}

export function computeStats(apps: Application[], now = new Date()): Stats {
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<Status, number>;
  const byContract = Object.fromEntries(CONTRACTS.map((c) => [c, 0])) as Record<Contract, number>;
  const delays: number[] = [];

  for (const app of apps) {
    byStatus[app.status]++;
    byContract[app.contract]++;
    if (app.appliedOn && app.responseOn) delays.push(daysBetween(app.appliedOn, app.responseOn));
  }

  const sent = apps.length - byStatus.a_envoyer;
  const answered = byStatus.entretien + byStatus.offre + byStatus.refusee;
  const reachedInterview = apps.filter(
    (a) => a.status === "entretien" || a.status === "offre" || a.interviewAt,
  ).length;

  const channels = new Map<string, { channel: string; sent: number; answered: number }>();
  for (const app of apps) {
    if (app.status === "a_envoyer") continue;
    const channel = app.source || "Non renseignée";
    const row = channels.get(channel) ?? { channel, sent: 0, answered: 0 };
    row.sent++;
    if (app.status !== "envoyee") row.answered++;
    channels.set(channel, row);
  }

  return {
    total: apps.length,
    sent,
    answered,
    interviewed: reachedInterview,
    responseRate: sent ? answered / sent : 0,
    interviewRate: sent ? reachedInterview / sent : 0,
    byStatus,
    byContract,
    averageResponseDays: delays.length ? delays.reduce((s, d) => s + d, 0) / delays.length : null,
    timedResponses: delays.length,
    byChannel: [...channels.values()].sort((a, b) => b.sent - a.sent),
    followUps: apps.filter((a) => needsFollowUp(a, now)).length,
  };
}

export function weeklyActivity(apps: Application[], weeks = 8, now = new Date()) {
  const monday = startOfWeek(now);
  const buckets = Array.from({ length: weeks }, (_, i) => {
    const start = new Date(monday);
    start.setDate(start.getDate() - (weeks - 1 - i) * 7);
    return { start, count: 0 };
  });
  for (const app of apps) {
    if (!app.appliedOn) continue;
    const week = startOfWeek(parseDate(app.appliedOn));
    const bucket = buckets.find((b) => b.start.getTime() === week.getTime());
    if (bucket) bucket.count++;
  }
  return buckets;
}

function startOfDay(d: Date) {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function startOfWeek(d: Date) {
  const copy = startOfDay(d);
  const shift = (copy.getDay() + 6) % 7;
  copy.setDate(copy.getDate() - shift);
  return copy;
}
