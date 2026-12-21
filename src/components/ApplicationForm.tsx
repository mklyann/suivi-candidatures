import { FormEvent, useEffect, useRef, useState } from "react";
import {
  Application,
  ApplicationDraft,
  CONTRACTS,
  emptyDraft,
  INTERVIEW_FORMATS,
  SOURCES,
  Status,
  STATUS_LABELS,
  STATUSES,
} from "../lib/types";
import { todayIso } from "../lib/dates";
import { extractFromMail } from "../lib/extraction";
import { followUpMailto } from "../lib/mail";

interface Props {
  initial?: Application;
  onSave: (draft: ApplicationDraft) => void;
  onClose: () => void;
  onDelete?: () => void;
}

function toDraft(app?: Application): ApplicationDraft {
  if (!app) return emptyDraft();
  const { id: _id, createdAt: _c, updatedAt: _u, ...draft } = app;
  return draft;
}

export default function ApplicationForm({ initial, onSave, onClose, onDelete }: Props) {
  const [draft, setDraft] = useState<ApplicationDraft>(() => toDraft(initial));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const dialog = useRef<HTMLFormElement>(null);
  const [mail, setMail] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState("");
  const [importNote, setImportNote] = useState("");

  const [aiReady, setAiReady] = useState(false);
  const importOpen = mail !== null;

  useEffect(() => {
    if (!importOpen) return;
    fetch("/api/extraire")
      .then((r) => r.json())
      .then((d) => setAiReady(d.ia === true))
      .catch(() => setAiReady(false));
  }, [importOpen]);

  function fill(fiche: Partial<ApplicationDraft>, how: string) {
    const found = Object.keys(fiche).length;
    setDraft((d) => ({ ...d, ...fiche }));
    setErrors({});
    setImportNote(
      found
        ? `${found} champ${found > 1 ? "s" : ""} rempli${found > 1 ? "s" : ""} ${how}. Vérifiez-les avant d'enregistrer.`
        : "Rien de reconnu dans ce mail. Remplissez la fiche à la main.",
    );
    setMail(null);
  }

  // N'envoie le mail à Anthropic que sur ce clic explicite ; sinon tout se passe dans le navigateur.
  async function importWithAi() {
    setImporting(true);
    setImportError("");
    try {
      const res = await fetch("/api/extraire", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mail }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.fiche) fill(data.fiche, "par l'IA");
      else setImportError(data.error ?? "L'analyse par l'IA a échoué. Utilisez la lecture dans le navigateur.");
    } catch {
      setImportError("Serveur injoignable. Utilisez la lecture dans le navigateur.");
    }
    setImporting(false);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab" || !dialog.current) return;
      const focusable = dialog.current.querySelectorAll<HTMLElement>("input, select, textarea, button, a[href]");
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  function set<K extends keyof ApplicationDraft>(key: K, value: ApplicationDraft[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors(({ [key]: _, ...rest }) => rest);
  }

  function validate(): Record<string, string> {
    const e: Record<string, string> = {};
    if (!draft.company.trim()) e.company = "Indiquez l'entreprise.";
    if (!draft.position.trim()) e.position = "Indiquez le poste.";
    if (draft.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email)) e.email = "Adresse email invalide.";
    if (draft.status !== "a_envoyer" && !draft.appliedOn) e.appliedOn = "Indiquez la date d'envoi.";
    if (draft.appliedOn && draft.responseOn && draft.responseOn < draft.appliedOn)
      e.responseOn = "La réponse ne peut pas précéder la candidature.";
    return e;
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length === 0) {
      onSave({ ...draft, company: draft.company.trim(), position: draft.position.trim(), email: draft.email.trim() });
    }
  }

  const showInterview = draft.status === "entretien" || draft.status === "offre" || !!draft.interviewAt;

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        ref={dialog}
        className="modal"
        onSubmit={submit}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-labelledby="form-title"
      >
        <header className="modal-head">
          <h2 id="form-title">{initial ? initial.company : "Nouvelle candidature"}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fermer">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </header>

        <div className="modal-body">
          {!initial && mail === null && (
            <button type="button" className="import-toggle" onClick={() => setMail("")}>
              Importer depuis un mail
              <span className="muted small">Collez un mail de candidature, de convocation ou de réponse pour remplir la fiche.</span>
            </button>
          )}
          {!initial && mail !== null && (
            <div className="import-box">
              <label className="field">
                <span className="field-label">Texte du mail</span>
                <textarea
                  rows={6}
                  value={mail}
                  onChange={(e) => setMail(e.target.value)}
                  placeholder="Collez ici l'objet, l'expéditeur et le corps du mail"
                  autoFocus
                />
              </label>
              <p className="muted small">
                {aiReady
                  ? "Deux lectures possibles : dans votre navigateur, sans rien envoyer, ou par l'IA Claude, qui comprend mieux les mails inhabituels mais reçoit le texte chez Anthropic."
                  : "Le mail est lu dans votre navigateur. Rien n'est envoyé."}
              </p>
              {importError && <p className="field-error">{importError}</p>}
              <div className="import-actions">
                <button type="button" className="btn ghost" onClick={() => setMail(null)}>
                  Annuler
                </button>
                {aiReady && (
                  <button type="button" className="btn ghost" onClick={importWithAi} disabled={importing || mail.trim().length < 30}>
                    {importing ? "Analyse en cours..." : "Envoyer à l'IA"}
                  </button>
                )}
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => fill(extractFromMail(mail, todayIso()), "depuis le mail")}
                  disabled={importing || mail.trim().length < 30}
                >
                  Remplir la fiche
                </button>
              </div>
            </div>
          )}
          {importNote && mail === null && <p className="muted small">{importNote}</p>}
          <fieldset>
            <legend>Le poste</legend>
            <div className="grid-2">
              <Field label="Entreprise" error={errors.company}>
                <input value={draft.company} onChange={(e) => set("company", e.target.value)} autoFocus={mail === null} />
              </Field>
              <Field label="Poste" error={errors.position}>
                <input value={draft.position} onChange={(e) => set("position", e.target.value)} />
              </Field>
              <Field label="Type de contrat" group>
                <div className="segmented">
                  {CONTRACTS.map((c) => (
                    <button
                      type="button"
                      key={c}
                      className={draft.contract === c ? "on" : ""}
                      aria-pressed={draft.contract === c}
                      onClick={() => set("contract", c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Ville">
                <input value={draft.location} onChange={(e) => set("location", e.target.value)} />
              </Field>
              <Field label="Trouvée sur">
                <select value={draft.source} onChange={(e) => set("source", e.target.value as ApplicationDraft["source"])}>
                  <option value="">Non renseigné</option>
                  {SOURCES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
              <Field label="Lien de l'offre">
                <input
                  type="url"
                  placeholder="https://"
                  value={draft.offerUrl}
                  onChange={(e) => set("offerUrl", e.target.value)}
                />
              </Field>
            </div>
          </fieldset>

          <fieldset>
            <legend>Contact</legend>
            <div className="grid-2">
              <Field label="Email de contact" error={errors.email}>
                <input type="email" value={draft.email} onChange={(e) => set("email", e.target.value)} />
              </Field>
              <Field label="Nom du contact">
                <input value={draft.contactName} onChange={(e) => set("contactName", e.target.value)} />
              </Field>
            </div>
          </fieldset>

          <fieldset>
            <legend>Suivi</legend>
            <div className="grid-2">
              <Field label="Statut">
                <select value={draft.status} onChange={(e) => set("status", e.target.value as Status)}>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Date de candidature" error={errors.appliedOn}>
                <input type="date" value={draft.appliedOn} onChange={(e) => set("appliedOn", e.target.value)} />
              </Field>
              <Field label="Date de réponse" error={errors.responseOn}>
                <input type="date" value={draft.responseOn} onChange={(e) => set("responseOn", e.target.value)} />
              </Field>
            </div>
            {showInterview && (
              <div className="grid-2">
                <Field label="Date et heure d'entretien">
                  <input
                    type="datetime-local"
                    value={draft.interviewAt}
                    onChange={(e) => set("interviewAt", e.target.value)}
                  />
                </Field>
                <Field label="Format d'entretien">
                  <select
                    value={draft.interviewFormat}
                    onChange={(e) => set("interviewFormat", e.target.value as ApplicationDraft["interviewFormat"])}
                  >
                    <option value="">Non précisé</option>
                    {INTERVIEW_FORMATS.map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                </Field>
              </div>
            )}
            {!showInterview && (
              <button type="button" className="link" onClick={() => set("status", "entretien")}>
                J'ai décroché un entretien
              </button>
            )}
          </fieldset>

          <Field label="Notes" wide>
            <textarea rows={3} value={draft.notes} onChange={(e) => set("notes", e.target.value)} />
          </Field>
        </div>

        <footer className="modal-foot">
          {onDelete && (
            <button
              type="button"
              className="btn ghost danger"
              onClick={onDelete}
            >
              Supprimer
            </button>
          )}
          {initial?.email && (
            <a className="btn ghost" href={followUpMailto({ ...initial, ...draft })}>
              Écrire un mail de relance
            </a>
          )}
          <span className="spacer" />
          <button type="button" className="btn ghost" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" className="btn primary">
            Enregistrer
          </button>
        </footer>
      </form>
    </div>
  );
}

function Field({
  label,
  error,
  wide,
  group,
  children,
}: {
  label: string;
  error?: string;
  wide?: boolean;
  group?: boolean;
  children: React.ReactNode;
}) {
  const Tag = group ? "div" : "label";
  return (
    <Tag className={`field${wide ? " wide" : ""}${error ? " invalid" : ""}`} role={group ? "group" : undefined}>
      <span className="field-label">{label}</span>
      {children}
      {error && <span className="field-error">{error}</span>}
    </Tag>
  );
}
