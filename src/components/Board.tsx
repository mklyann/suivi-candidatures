import { useEffect, useState } from "react";
import { Application, Status, STATUS_LABELS, STATUSES } from "../lib/types";
import { formatDate, formatDateTime } from "../lib/dates";
import { needsFollowUp } from "../lib/insights";
import { isSample } from "../lib/sample";

interface Props {
  apps: Application[];
  onOpen: (app: Application) => void;
  onMove: (id: string, status: Status) => void;
}

export default function Board({ apps, onOpen, onMove }: Props) {
  const [dragged, setDragged] = useState<string | null>(null);
  const [over, setOver] = useState<Status | null>(null);
  const [moved, setMoved] = useState<string | null>(null);

  // la carte change de colonne, donc React la recrée : on lui rend le focus
  useEffect(() => {
    if (moved) document.querySelector<HTMLElement>(`[data-id="${moved}"]`)?.focus();
  }, [apps, moved]);

  function step(id: string, to: Status) {
    onMove(id, to);
    setMoved(id);
  }

  return (
    <section className="board">
      {STATUSES.map((status) => {
        const column = apps.filter((a) => a.status === status);
        return (
          <div
            key={status}
            className={`column${over === status ? " drop" : ""}`}
            style={{ ["--c" as string]: `var(--s-${status})` }}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(status);
            }}
            onDragLeave={() => setOver((s) => (s === status ? null : s))}
            onDrop={(e) => {
              e.preventDefault();
              const id = e.dataTransfer.getData("text/plain") || dragged;
              if (id) onMove(id, status);
              setDragged(null);
              setOver(null);
            }}
          >
            <header className="column-head">
              <span className={`dot status-${status}`} />
              <h2>{STATUS_LABELS[status]}</h2>
              <span className="counter">{column.length}</span>
            </header>
            <div className="cards">
              {column.map((app) => (
                <article
                  key={app.id}
                  className={`card${dragged === app.id ? " dragging" : ""}`}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", app.id);
                    e.dataTransfer.effectAllowed = "move";
                    setDragged(app.id);
                  }}
                  onDragEnd={() => {
                    setDragged(null);
                    setOver(null);
                  }}
                  onClick={() => onOpen(app)}
                  tabIndex={0}
                  data-id={app.id}
                  aria-label={`${app.company}, ${app.position}. Entrée pour ouvrir, flèches gauche et droite pour changer d'étape.`}
                  onKeyDown={(e) => {
                    const i = STATUSES.indexOf(status);
                    if (e.key === "Enter") {
                      e.preventDefault();
                      onOpen(app);
                    }
                    else if (e.key === "ArrowLeft" && i > 0) step(app.id, STATUSES[i - 1]);
                    else if (e.key === "ArrowRight" && i < STATUSES.length - 1) step(app.id, STATUSES[i + 1]);
                  }}
                >
                  <div className="card-top">
                    <strong>
                      {app.company}
                      {isSample(app) && <span className="tag-sample">Exemple</span>}
                    </strong>
                    <span className="pill">{app.contract}</span>
                  </div>
                  <p className="card-position">{app.position}</p>
                  <div className="card-meta">
                    {app.interviewAt && status === "entretien" ? (
                      <span>Entretien {formatDateTime(app.interviewAt)}</span>
                    ) : app.appliedOn ? (
                      <span>Envoyée le {formatDate(app.appliedOn)}</span>
                    ) : (
                      <span>Pas encore envoyée</span>
                    )}
                    {needsFollowUp(app) && <span className="flag">À relancer</span>}
                  </div>
                  <label className="move-select" onClick={(e) => e.stopPropagation()}>
                    <span>Déplacer vers</span>
                    <select value={status} onChange={(e) => onMove(app.id, e.target.value as Status)}>
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {STATUS_LABELS[s]}
                        </option>
                      ))}
                    </select>
                  </label>
                </article>
              ))}
              {column.length === 0 && <p className="column-empty">Glissez une carte ici</p>}
            </div>
          </div>
        );
      })}
    </section>
  );
}
