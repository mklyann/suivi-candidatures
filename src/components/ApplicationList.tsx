import { useMemo, useState } from "react";
import { Application, Contract, CONTRACTS, Status, STATUS_LABELS, STATUSES } from "../lib/types";
import { formatDate, formatDateTime } from "../lib/dates";
import { needsFollowUp } from "../lib/insights";
import StatusBadge from "./StatusBadge";
import { isSample } from "../lib/sample";

type Sort = "recent" | "oldest" | "company" | "interview";

interface Props {
  apps: Application[];
  onOpen: (app: Application) => void;
}

export default function ApplicationList({ apps, onOpen }: Props) {
  const [query, setQuery] = useState("");
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [status, setStatus] = useState<Status | "all">("all");
  const [sort, setSort] = useState<Sort>("recent");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = apps.filter((a) => {
      if (contracts.length && !contracts.includes(a.contract)) return false;
      if (status !== "all" && a.status !== status) return false;
      if (!q) return true;
      return [a.company, a.position, a.location, a.email, a.notes].some((f) => f.toLowerCase().includes(q));
    });
    return filtered.sort((a, b) => {
      switch (sort) {
        case "company":
          return a.company.localeCompare(b.company, "fr");
        case "oldest":
          return (a.appliedOn || "9").localeCompare(b.appliedOn || "9");
        case "interview":
          return (a.interviewAt || "9").localeCompare(b.interviewAt || "9");
        default:
          return (b.appliedOn || "9").localeCompare(a.appliedOn || "9");
      }
    });
  }, [apps, query, contracts, status, sort]);

  const toggleContract = (c: Contract) =>
    setContracts((list) => (list.includes(c) ? list.filter((x) => x !== c) : [...list, c]));

  return (
    <section className="list-view">
      <div className="toolbar">
        <input
          className="search"
          type="search"
          placeholder="Rechercher une entreprise, un poste, une ville..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="chips" role="group" aria-label="Type de contrat">
          {CONTRACTS.map((c) => (
            <button
              key={c}
              className={contracts.includes(c) ? "chip on" : "chip"}
              aria-pressed={contracts.includes(c)}
              onClick={() => toggleContract(c)}
            >
              {c}
            </button>
          ))}
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value as Status | "all")} aria-label="Statut">
          <option value="all">Tous les statuts</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Trier">
          <option value="recent">Plus récentes</option>
          <option value="oldest">Plus anciennes</option>
          <option value="company">Entreprise (A-Z)</option>
          <option value="interview">Date d'entretien</option>
        </select>
      </div>

      <p className="muted small result-count">
        {visible.length} candidature{visible.length > 1 ? "s" : ""}
      </p>

      {visible.length === 0 ? (
        <p className="empty-inline">Aucune candidature ne correspond à ces filtres.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Entreprise</th>
                <th>Contrat</th>
                <th>Candidature</th>
                <th>Statut</th>
                <th>Entretien</th>
                <th>Contact</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((app) => (
                <tr key={app.id} onClick={() => onOpen(app)} tabIndex={0} onKeyDown={(e) => {
                    if (e.key !== "Enter") return;
                    e.preventDefault();
                    onOpen(app);
                  }}>
                  <td data-label="Entreprise">
                    <strong>{app.company}</strong>
                    {isSample(app) && <span className="tag-sample">Exemple</span>}
                    <span className="muted small block">
                      {app.position}
                      {app.location && ` · ${app.location}`}
                    </span>
                  </td>
                  <td data-label="Contrat">
                    <span className="pill">{app.contract}</span>
                  </td>
                  <td data-label="Candidature">
                    {app.appliedOn ? formatDate(app.appliedOn) : <span className="muted">Pas encore envoyée</span>}
                    {needsFollowUp(app) && <span className="flag">À relancer</span>}
                  </td>
                  <td data-label="Statut">
                    <StatusBadge status={app.status} />
                  </td>
                  <td data-label="Entretien">
                    {app.interviewAt ? (
                      <>
                        {formatDateTime(app.interviewAt)}
                        {app.interviewFormat && <span className="muted small block">{app.interviewFormat}</span>}
                      </>
                    ) : (
                      <span className="muted">-</span>
                    )}
                  </td>
                  <td data-label="Contact">
                    {app.email ? (
                      <a href={`mailto:${app.email}`} onClick={(e) => e.stopPropagation()}>
                        {app.email}
                      </a>
                    ) : (
                      <span className="muted">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
