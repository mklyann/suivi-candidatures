import { useState } from "react";
import { Application, Status, STATUS_LABELS, STATUSES } from "../lib/types";
import { formatDate, formatDateTime } from "../lib/dates";
import { needsFollowUp } from "../lib/insights";

interface Props {
  apps: Application[];
  onOpen: (app: Application) => void;
  onMove: (id: string, status: Status) => void;
}

export default function Board({ apps, onOpen, onMove }: Props) {
  const [dragged, setDragged] = useState<string | null>(null);
  const [over, setOver] = useState<Status | null>(null);

  return (
    <section className="board">
      {STATUSES.map((status) => {
        const column = apps.filter((a) => a.status === status);
        return (
          <div
            key={status}
            className={`column${over === status ? " drop" : ""}`}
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
                >
                  <div className="card-top">
                    <strong>{app.company}</strong>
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
                    <span className="sr-only">Déplacer vers</span>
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
