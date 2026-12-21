import { useEffect, useLayoutEffect, useState } from "react";

const STEPS = [
  {
    target: '[data-tour="nouvelle"]',
    title: "Ajoutez une candidature",
    text: "Remplissez la fiche à la main, ou collez un mail de réponse pour qu'elle se remplisse toute seule.",
  },
  {
    target: '[data-tour="import"]',
    title: "Importez ce que vous avez déjà",
    text: "Un PDF de votre page Candidatures Indeed ou de l'export Hellowork ajoute toutes vos candidatures d'un coup.",
  },
  {
    target: '[data-tour="etapes"]',
    title: "Suivez chaque étape",
    text: "Glissez une candidature d'une colonne à l'autre quand vous recevez une réponse ou un entretien.",
  },
  {
    target: ".kpis",
    title: "Gardez un œil sur vos chiffres",
    text: "Le tableau de bord calcule votre taux de réponse, rappelle vos entretiens et les relances à faire après 10 jours.",
  },
];

interface Props {
  onClose: () => void;
  onStartEmpty: () => void;
}

export default function Welcome({ onClose, onStartEmpty }: Props) {
  const [step, setStep] = useState<number | null>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      // Garde le focus dans la carte ou la bulle.
      const buttons = [...document.querySelectorAll<HTMLElement>(".welcome button, .tour-tip button")];
      if (e.key !== "Tab" || !buttons.length) return;
      const at = buttons.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? (at <= 0 ? buttons.length - 1 : at - 1) : (at + 1) % buttons.length;
      e.preventDefault();
      buttons[next].focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useLayoutEffect(() => {
    if (step === null) return;
    const el = document.querySelector(STEPS[step].target);
    el?.scrollIntoView({ block: "center" });
    const measure = () => setRect(el?.getBoundingClientRect() ?? null);
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure);
    };
  }, [step]);

  if (step === null) {
    return (
      <div className="overlay">
        <div className="welcome" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
          <h2 id="welcome-title">Bienvenue</h2>
          <p className="muted">
            Ce site suit vos candidatures d'alternance, de stage ou d'emploi. Les candidatures affichées sont des exemples
            pour découvrir l'outil.
          </p>
          <ul className="welcome-steps">
            <li>
              <span aria-hidden>+</span>
              <div>
                <b>Ajoutez une candidature</b>
                <p className="muted">À la main, ou en collant un mail de réponse pour remplir la fiche.</p>
              </div>
            </li>
            <li>
              <span aria-hidden>PDF</span>
              <div>
                <b>Importez votre liste Indeed ou Hellowork</b>
                <p className="muted">Depuis le menu Importer / exporter.</p>
              </div>
            </li>
            <li>
              <span aria-hidden>✓</span>
              <div>
                <b>Suivez chaque étape</b>
                <p className="muted">Relances après 10 jours, entretiens à venir, vue par étapes.</p>
              </div>
            </li>
          </ul>
          <div className="welcome-actions">
            <button className="btn ghost" onClick={onClose}>
              Garder les exemples
            </button>
            <button className="btn ghost" onClick={onStartEmpty}>
              Partir d'une liste vide
            </button>
            <button className="btn primary" onClick={() => setStep(0)} autoFocus>
              Faire la visite
            </button>
          </div>
        </div>
      </div>
    );
  }

  const last = step === STEPS.length - 1;
  const width = Math.min(340, window.innerWidth - 32);
  const below = !rect || rect.bottom + 220 < window.innerHeight;
  const tipStyle = rect
    ? {
        width,
        left: Math.max(16, Math.min(rect.right - width, window.innerWidth - width - 16)),
        ...(below ? { top: rect.bottom + 14 } : { bottom: window.innerHeight - rect.top + 14 }),
      }
    : { width, left: (window.innerWidth - width) / 2, top: window.innerHeight / 3 };

  return (
    <>
      {rect ? (
        <div
          className="tour-hole"
          style={{ left: rect.left - 6, top: rect.top - 6, width: rect.width + 12, height: rect.height + 12 }}
          aria-hidden
        />
      ) : (
        <div className="overlay" aria-hidden />
      )}
      <div className="tour-tip" style={tipStyle} role="dialog" aria-modal="true" aria-labelledby="tour-title">
        <p className="muted small">
          Étape {step + 1} sur {STEPS.length}
        </p>
        <h2 id="tour-title">{STEPS[step].title}</h2>
        <p className="muted">{STEPS[step].text}</p>
        <div className="tour-actions">
          <span className="tour-dots" aria-hidden>
            {STEPS.map((_, n) => (
              <i key={n} className={n === step ? "on" : undefined} />
            ))}
          </span>
          {!last && (
            <button className="btn ghost" onClick={onClose}>
              Passer
            </button>
          )}
          <button key={step} className="btn primary" onClick={() => (last ? onClose() : setStep(step + 1))} autoFocus>
            {last ? "Terminer" : "Suivant"}
          </button>
        </div>
      </div>
    </>
  );
}
