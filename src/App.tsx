import { useEffect, useRef, useState } from "react";
import { Application } from "./lib/types";
import { toCsv } from "./lib/csv";
import { parseApplications } from "./lib/storage";
import { todayIso } from "./lib/dates";
import { sampleApplications } from "./lib/sample";
import { useApplications } from "./useApplications";
import Dashboard from "./components/Dashboard";
import ApplicationList from "./components/ApplicationList";
import Board from "./components/Board";
import ApplicationForm from "./components/ApplicationForm";

type View = "dashboard" | "list" | "board";

const VIEWS: [View, string][] = [
  ["dashboard", "Tableau de bord"],
  ["list", "Candidatures"],
  ["board", "Étapes"],
];

type Editing = { mode: "new" } | { mode: "edit"; app: Application } | null;

export default function App() {
  const { apps, setApps, add, update, move, remove } = useApplications();
  const [view, setView] = useState<View>("dashboard");
  const [editing, setEditing] = useState<Editing>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [removed, setRemoved] = useState<Application | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    const onClick = (e: MouseEvent) => !menu.current?.contains(e.target as Node) && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!removed) return;
    const timer = setTimeout(() => setRemoved(null), 6000);
    return () => clearTimeout(timer);
  }, [removed]);

  const open = (app: Application) => setEditing({ mode: "edit", app });

  function download(content: string, name: string, type: string) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
    setMenuOpen(false);
  }

  async function importFile(file: File) {
    try {
      const imported = parseApplications(await file.text());
      if (confirm(`Remplacer vos ${apps.length} candidatures par les ${imported.length} du fichier ?`)) {
        setApps(imported);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "Fichier illisible.");
    }
    setMenuOpen(false);
  }

  const stamp = todayIso();

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden />
          <span>Suivi des candidatures</span>
        </div>

        <nav className="tabs" aria-label="Vues">
          {VIEWS.map(([key, label]) => (
            <button
              key={key}
              className={view === key ? "tab active" : "tab"}
              onClick={() => setView(key)}
              aria-current={view === key ? "page" : undefined}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="topbar-actions">
          <div className="menu" ref={menu}>
            <button className="btn ghost" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen}>
              Importer / exporter
            </button>
            {menuOpen && (
              <div className="menu-panel" role="menu">
                <button onClick={() => download(toCsv(apps), `candidatures-${stamp}.csv`, "text/csv")}>
                  Exporter en CSV (Excel)
                </button>
                <button
                  onClick={() =>
                    download(JSON.stringify(apps, null, 2), `candidatures-${stamp}.json`, "application/json")
                  }
                >
                  Sauvegarder (JSON)
                </button>
                <button onClick={() => fileInput.current?.click()}>Restaurer une sauvegarde</button>
                <button
                  onClick={() => {
                    if (!apps.length || confirm("Remplacer vos candidatures par les exemples ?")) setApps(sampleApplications());
                    setMenuOpen(false);
                  }}
                >
                  Recharger les exemples
                </button>
                <button
                  className="danger"
                  onClick={() => {
                    if (confirm("Supprimer toutes les candidatures ?")) setApps([]);
                    setMenuOpen(false);
                  }}
                >
                  Tout effacer
                </button>
              </div>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="application/json"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) importFile(file);
                e.target.value = "";
              }}
            />
          </div>
          <button className="btn primary" onClick={() => setEditing({ mode: "new" })}>
            Nouvelle candidature
          </button>
        </div>
      </header>

      <main className="content">
        {view === "dashboard" && <Dashboard apps={apps} onOpen={open} onShowAll={() => setView("list")} onCreate={() => setEditing({ mode: "new" })} />}
        {view === "list" && <ApplicationList apps={apps} onOpen={open} />}
        {view === "board" && <Board apps={apps} onOpen={open} onMove={move} />}
      </main>

      {editing && (
        <ApplicationForm
          initial={editing.mode === "edit" ? editing.app : undefined}
          onClose={() => setEditing(null)}
          onSave={(draft) => {
            if (editing.mode === "edit") update(editing.app.id, draft);
            else add(draft);
            setEditing(null);
          }}
          onDelete={
            editing.mode === "edit"
              ? () => {
                  remove(editing.app.id);
                  setRemoved(editing.app);
                  setEditing(null);
                }
              : undefined
          }
        />
      )}
      {removed && (
        <div className="toast" role="status">
          <span>Candidature chez {removed.company} supprimée.</span>
          <button
            className="link"
            onClick={() => {
              setApps((list) => [removed, ...list]);
              setRemoved(null);
            }}
          >
            Annuler
          </button>
        </div>
      )}
    </div>
  );
}
