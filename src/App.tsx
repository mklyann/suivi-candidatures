import { useEffect, useRef, useState } from "react";
import { Application, emptyDraft } from "./lib/types";
import { parseJobBoard, pdfItems } from "./lib/jobBoards";
import { toCsv } from "./lib/csv";
import { parseApplications } from "./lib/storage";
import { todayIso } from "./lib/dates";
import { isSample, sampleApplications } from "./lib/sample";
import { useApplications } from "./useApplications";
import Dashboard from "./components/Dashboard";
import ApplicationList from "./components/ApplicationList";
import Board from "./components/Board";
import ApplicationForm from "./components/ApplicationForm";
import Welcome from "./components/Welcome";
import { loadApplications } from "./lib/storage";

type View = "dashboard" | "list" | "board";

const VIEWS: [View, string][] = [
  ["dashboard", "Tableau de bord"],
  ["list", "Candidatures"],
  ["board", "Étapes"],
];

const WELCOME_KEY = "suivi-candidatures:accueil";

type Editing = { mode: "new" } | { mode: "edit"; app: Application } | null;

export default function App() {
  const { apps, setApps, add, update, move, remove } = useApplications();
  const [view, setView] = useState<View>("dashboard");
  const [editing, setEditing] = useState<Editing>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [removed, setRemoved] = useState<Application | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const pdfInput = useRef<HTMLInputElement>(null);
  // Première visite : rien d'enregistré et carte d'accueil jamais fermée.
  const [welcome, setWelcome] = useState(() => {
    try {
      return !localStorage.getItem(WELCOME_KEY) && loadApplications() === null;
    } catch {
      return false;
    }
  });

  function closeWelcome() {
    setWelcome(false);
    try {
      localStorage.setItem(WELCOME_KEY, "1");
    } catch {
      return;
    }
  }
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

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view]);

  const samples = apps.filter(isSample).length;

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

  async function importPdf(file: File) {
    setMenuOpen(false);
    try {
      const known = new Set(apps.map((a) => `${a.company}|${a.position}`.toLowerCase()));
      const found = parseJobBoard(await pdfItems(file), todayIso());
      const fresh = found.filter((f) => !known.has(`${f.company}|${f.position}`.toLowerCase()));
      if (!found.length) {
        alert("Aucune candidature trouvée. Pour Indeed, enregistrez en PDF la page « Mes emplois », onglet « Candidatures envoyées » (Imprimer, puis Enregistrer au format PDF). Pour Hellowork, utilisez l'export PDF de vos candidatures.");
      } else if (!fresh.length) {
        alert(`Les ${found.length} candidatures de ce PDF sont déjà dans la liste.`);
      } else {
        const list = fresh.slice(0, 12).map((f) => `- ${f.position}, ${f.company}`).join("\n");
        const more = fresh.length > 12 ? `\n... et ${fresh.length - 12} autres` : "";
        const dup = found.length - fresh.length;
        const skipped = dup ? `\n\n${dup > 1 ? `${dup} déjà présentes seront ignorées` : "1 déjà présente sera ignorée"}.` : "";
        if (confirm(`Ajouter ${fresh.length} candidature${fresh.length > 1 ? "s" : ""} ?\n\n${list}${more}${skipped}`)) {
          fresh.reverse().forEach((f) => add({ ...emptyDraft(), ...f }));
        }
      }
    } catch {
      alert("Ce fichier n'a pas pu être lu comme un PDF.");
    }
  }

  const stamp = todayIso();

  return (
    <div className="app">
      <div className="signature">
        <p>
          Un projet de Yann Moukoulou, en recherche d'alternance en data et IA pour la rentrée 2027.
        </p>
        <nav aria-label="Liens de l'auteur">
          <a href="https://yannmoukoulou.com">Portfolio</a>
          <a href="https://github.com/mklyann/suivi-candidatures">GitHub</a>
          <a href="https://linkedin.com/in/yann-moukoulou">LinkedIn</a>
          <a href="https://yannmoukoulou.com/CV_Yann_MOUKOULOU.pdf">CV</a>
        </nav>
      </div>
      <header className="topbar">
        <div className="brand">
          <svg className="brand-mark" viewBox="0 0 24 24" aria-hidden>
            <rect width="24" height="24" rx="6" />
            <path d="M6.5 12.5l3.5 3.5 7.5-8" />
          </svg>
          <span>Suivi des candidatures</span>
        </div>

        <nav className="tabs" aria-label="Vues">
          {VIEWS.map(([key, label]) => (
            <button
              key={key}
              className={view === key ? "tab active" : "tab"}
              onClick={() => setView(key)}
              aria-current={view === key ? "page" : undefined}
              data-tour={key === "board" ? "etapes" : undefined}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="topbar-actions">
          <div className="menu" ref={menu}>
            <button className="btn ghost" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} data-tour="import">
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
                <button onClick={() => pdfInput.current?.click()}>Importer un PDF Indeed ou Hellowork</button>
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
            <input
              ref={pdfInput}
              type="file"
              accept="application/pdf"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) importPdf(file);
                e.target.value = "";
              }}
            />
          </div>
          <button className="btn primary" onClick={() => setEditing({ mode: "new" })} data-tour="nouvelle">
            Nouvelle candidature
          </button>
        </div>
      </header>

      <main className="content">
        {samples > 0 && (
          <div className="sample-note">
            <p>
              Les fiches marquées Exemple sont fictives : elles servent à essayer l'outil.
            </p>
            <button
              className="btn ghost"
              onClick={() => {
                if (confirm(`Retirer les ${samples} fiches d'exemple ? Vos propres candidatures sont gardées.`)) {
                  setApps((list) => list.filter((a) => !isSample(a)));
                }
              }}
            >
              Commencer avec mes données
            </button>
          </div>
        )}
        {view === "dashboard" && <Dashboard apps={apps} onOpen={open} onShowAll={() => setView("list")} onCreate={() => setEditing({ mode: "new" })} />}
        {view === "list" && <ApplicationList apps={apps} onOpen={open} />}
        {view === "board" && <Board apps={apps} onOpen={open} onMove={move} />}
      </main>

      <footer className="footer">
        <p>
          Conçu et développé par <a href="https://yannmoukoulou.com">Yann Moukoulou</a>, étudiant en informatique à la
          recherche d'une alternance en data et IA pour la rentrée 2027. React, TypeScript, Vite, Vitest, pdf.js et l'API
          Claude, déployé sur Vercel.{" "}
          <a href="https://github.com/mklyann/suivi-candidatures">Voir le code sur GitHub</a>
        </p>
        <p>
          Vos candidatures restent dans ce navigateur, sans compte ni serveur. Effacer les données du navigateur les
          supprime : pensez à{" "}
          <button className="link" onClick={() => download(JSON.stringify(apps, null, 2), `candidatures-${stamp}.json`, "application/json")}>
            télécharger une sauvegarde
          </button>
          .
        </p>
      </footer>

      {welcome && (
        <Welcome
          onClose={closeWelcome}
          onStartEmpty={() => {
            setApps([]);
            closeWelcome();
          }}
        />
      )}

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
