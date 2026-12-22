import { Application, CONTRACTS } from "../lib/types";
import { computeStats, needsFollowUp, upcomingInterviews, weeklyActivity } from "../lib/insights";
import { daysBetween, formatDate, formatDateTime, relativeDays } from "../lib/dates";
import { followUpMailto } from "../lib/mail";
import StatusBadge from "./StatusBadge";
import { isSample } from "../lib/sample";

interface Props {
  apps: Application[];
  onOpen: (app: Application) => void;
  onShowAll: () => void;
  onCreate?: () => void;
}

const percent = (v: number) => `${Math.round(v * 100)} %`;
const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

export default function Dashboard({ apps, onOpen, onShowAll, onCreate }: Props) {
  const stats = computeStats(apps);
  const interviews = upcomingInterviews(apps);
  const followUps = apps.filter((a) => needsFollowUp(a));
  const weeks = weeklyActivity(apps);
  const maxWeek = Math.max(4, ...weeks.map((w) => w.count));
  const maxContract = Math.max(1, ...Object.values(stats.byContract));

  if (apps.length === 0) {
    return (
      <section className="empty">
        <h2>Aucune candidature pour l'instant</h2>
        <p>Notez chaque candidature envoyée pour suivre les réponses, les entretiens et les relances.</p>
        {onCreate && (
          <button className="btn primary" onClick={onCreate}>
            Ajouter une candidature
          </button>
        )}
      </section>
    );
  }

  return (
    <div className="dashboard">
      <header className="hero">
        <h1>
          {plural(stats.sent, "candidature envoyée", "candidatures envoyées")}, {plural(stats.answered, "réponse", "réponses")}.
        </h1>
        <p className="muted">
          {interviews[0]
            ? `Prochain entretien : ${interviews[0].company}, ${new Date(interviews[0].interviewAt).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}.`
            : followUps.length
              ? `${plural(followUps.length, "relance", "relances")} à faire cette semaine.`
              : "Aucun entretien prévu pour l'instant."}
        </p>
      </header>

      <section className="kpis">
        <Kpi label="Candidatures envoyées" value={String(stats.sent)} hint={`${stats.total} au total`} />
        <Kpi label="Taux de réponse" value={percent(stats.responseRate)} hint={`${stats.answered} sur ${stats.sent} : entretien, offre ou refus`} />
        <Kpi label="Taux d'entretien" value={percent(stats.interviewRate)} hint={`${stats.interviewed} sur ${stats.sent} envoyées`} />
        <Kpi
          label="Délai moyen de réponse"
          value={stats.averageResponseDays === null ? "-" : `${Math.round(stats.averageResponseDays)} j`}
          hint={`entre envoi et réponse, sur ${stats.timedResponses} réponse${stats.timedResponses > 1 ? "s" : ""}`}
        />
      </section>

      <section className="panel">
        <header className="panel-head">
          <h2>Prochains entretiens</h2>
        </header>
        {interviews.length === 0 ? (
          <p className="muted">Aucun entretien prévu.</p>
        ) : (
          <ul className="rows">
            {interviews.map((app) => (
              <li key={app.id}>
                <button className="row" onClick={() => onOpen(app)}>
                  <div className="date-block">
                    <span className="date-day">{new Date(app.interviewAt).getDate()}</span>
                    <span className="date-month">
                      {new Date(app.interviewAt).toLocaleDateString("fr-FR", { month: "short" })}
                    </span>
                  </div>
                  <div className="row-main">
                    <strong>
                      {app.company}
                      {isSample(app) && <span className="tag-sample">Exemple</span>}
                    </strong>
                    <span className="muted">
                      {app.position} · {formatDateTime(app.interviewAt)}
                    </span>
                  </div>
                  <span className="pill">{app.interviewFormat || "Format à préciser"}</span>
                  <span className="muted small">{relativeDays(app.interviewAt)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <header className="panel-head">
          <h2>Relances à faire</h2>
          <span className="counter">{followUps.length}</span>
        </header>
        {followUps.length === 0 ? (
          <p className="muted">Rien à relancer. Une candidature sans réponse depuis 10 jours apparaîtra ici.</p>
        ) : (
          <ul className="rows">
            {followUps.map((app) => (
              <li key={app.id} className="follow-up">
                <button className="link" onClick={() => onOpen(app)}>
                  <strong>
                    {app.company}
                    {isSample(app) && <span className="tag-sample">Exemple</span>}
                  </strong>
                  <span className="muted small">
                    envoyée le {formatDate(app.appliedOn)}, sans réponse depuis {daysBetween(app.appliedOn, new Date())} jours
                  </span>
                </button>
                {app.email ? (
                  <a className="btn small" href={followUpMailto(app)}>
                    Relancer par mail
                  </a>
                ) : (
                  <span className="muted small">Pas d'email</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <header className="panel-head">
          <h2>Candidatures par semaine</h2>
        </header>
        <div className="bars" role="img" aria-label="Nombre de candidatures envoyées sur les 8 dernières semaines">
          {weeks.map((w) => (
            <div key={w.start.toISOString()} className="bar-col">
              <span className="bar-value">{w.count || ""}</span>
              <div className="bar" style={{ height: `${(w.count / maxWeek) * 100}%` }} />
              <span className="bar-label">
                {w.start.toLocaleDateString("fr-FR", { day: "numeric", month: "numeric" })}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <header className="panel-head">
          <h2>Par type de contrat</h2>
        </header>
        <ul className="hbars">
          {CONTRACTS.map((c) => (
            <li key={c}>
              <span>{c}</span>
              <div className="hbar-track">
                <div className="hbar" style={{ width: `${(stats.byContract[c] / maxContract) * 100}%` }} />
              </div>
              <span className="hbar-value">{stats.byContract[c]}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel span-2">
        <header className="panel-head">
          <h2>Réponses par canal</h2>
        </header>
        {stats.byChannel.length ? (
          <ul className="hbars channels">
            {stats.byChannel.map((c) => (
              <li key={c.channel}>
                <span>{c.channel}</span>
                <div className="hbar-track">
                  <div className="hbar" style={{ width: `${(c.answered / c.sent) * 100}%` }} />
                </div>
                <span className="hbar-value">
                  {c.answered} sur {c.sent}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">Aucune candidature envoyée pour l'instant.</p>
        )}
      </section>

      <section className="panel span-2">
        <header className="panel-head">
          <h2>Dernières mises à jour</h2>
          <button className="link" onClick={onShowAll}>
            Tout voir
          </button>
        </header>
        <ul className="rows">
          {[...apps]
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
            .slice(0, 5)
            .map((app) => (
              <li key={app.id}>
                <button className="row" onClick={() => onOpen(app)}>
                  <div className="row-main">
                    <strong>
                      {app.company}
                      {isSample(app) && <span className="tag-sample">Exemple</span>}
                    </strong>
                    <span className="muted">
                      {app.position} · {app.contract}
                    </span>
                  </div>
                  <StatusBadge status={app.status} />
                </button>
              </li>
            ))}
        </ul>
      </section>
    </div>
  );
}

function Kpi({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="kpi">
      <span className="kpi-label">{label}</span>
      <span className="kpi-value">{value}</span>
      <span className="kpi-hint">{hint}</span>
    </div>
  );
}
