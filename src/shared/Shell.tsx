import { useEffect, useRef, useState } from "react";
import type { FormEvent, PropsWithChildren } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { trackEvent } from "../lib/analytics";
import { readWarEraApiKey, saveWarEraApiKey, WARERA_API_KEY_EVENT, WARERA_API_KEY_STORAGE } from "../lib/wareraApiKey";
import { HeaderSearch } from "./HeaderSearch";
import { ToolsDrawer } from "./ToolsDrawer";

export function Shell({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [apiKeyOpen, setApiKeyOpen] = useState(false);
  const [apiKeyVisible, setApiKeyVisible] = useState(false);
  const [apiKeyValue, setApiKeyValue] = useState("");
  const [apiKeySaved, setApiKeySaved] = useState(false);
  const [apiKeyStatus, setApiKeyStatus] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [submitState, setSubmitState] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [submitMessage, setSubmitMessage] = useState("");
  const [invalidFields, setInvalidFields] = useState({ subject: false, message: false });
  const [toolsOpen, setToolsOpen] = useState(false);
  const feedbackTriggerRef = useRef<HTMLButtonElement | null>(null);
  const feedbackModalRef = useRef<HTMLDialogElement | null>(null);
  const feedbackSubjectRef = useRef<HTMLInputElement | null>(null);
  const feedbackMessageRef = useRef<HTMLTextAreaElement | null>(null);
  const toolsTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setApiKeyValue(readWarEraApiKey());
    setApiKeySaved(Boolean(readWarEraApiKey()));
  }, []);

  useEffect(() => {
    function syncApiKey() {
      const savedKey = readWarEraApiKey();
      setApiKeyValue(savedKey);
      setApiKeySaved(Boolean(savedKey));
    }

    function handleStorage(event: StorageEvent) {
      if (event.key && event.key !== WARERA_API_KEY_STORAGE) {
        return;
      }

      syncApiKey();
    }

    window.addEventListener(WARERA_API_KEY_EVENT, syncApiKey as EventListener);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(WARERA_API_KEY_EVENT, syncApiKey as EventListener);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  useEffect(() => {
    if (!feedbackOpen) {
      return;
    }

    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = feedbackModalRef.current;
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    if (dialog && !dialog.open) dialog.showModal();
    window.setTimeout(() => feedbackSubjectRef.current?.focus(), 0);
    return () => {
      if (dialog?.open) dialog.close();
      document.documentElement.style.overflow = previousOverflow;
      (feedbackTriggerRef.current ?? previouslyFocused)?.focus();
    };
  }, [feedbackOpen]);

  function openFeedback() {
    trackEvent("Klik feedback", { props: { location: "header" } });
    setFeedbackOpen(true);
    setSubmitState("idle");
    setSubmitMessage("");
    setInvalidFields({ subject: false, message: false });
  }

  function toggleApiKey() {
    const nextOpen = !apiKeyOpen;
    setApiKeyOpen(nextOpen);
    if (!nextOpen) {
      setApiKeyStatus("");
      setApiKeyVisible(false);
      return;
    }

    const savedKey = readWarEraApiKey();
    setApiKeyValue(savedKey);
    setApiKeySaved(Boolean(savedKey));
    setApiKeyStatus(savedKey ? "WarEra nalog je već povezan. Ovde možeš da zameniš ključ." : "");
    trackEvent("Klik API kljuc", { props: { location: "header" } });
  }

  function handleApiKeySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const savedKey = saveWarEraApiKey(apiKeyValue);
    setApiKeyValue(savedKey);
    setApiKeySaved(Boolean(savedKey));
    setApiKeyStatus(savedKey ? "WarEra nalog je povezan. Učitaću tvoje podatke kada sledeći put otvoriš profil." : "WarEra nalog više nije povezan.");
    queryClient.invalidateQueries({ queryKey: ["warera"] });
    trackEvent(savedKey ? "Sacuvan API kljuc" : "Obrisan API kljuc", { props: { location: "header" } });
  }

  async function handleFeedbackSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextInvalidFields = { subject: !subject.trim(), message: !message.trim() };
    if (nextInvalidFields.subject || nextInvalidFields.message) {
      setInvalidFields(nextInvalidFields);
      setSubmitState("error");
      setSubmitMessage("Popuni temu i poruku.");
      (nextInvalidFields.subject ? feedbackSubjectRef.current : feedbackMessageRef.current)?.focus();
      return;
    }

    setSubmitState("sending");
    setSubmitMessage("");

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          subject: subject.trim(),
          message: message.trim(),
          playerName: playerName.trim() || null,
          page: window.location.pathname,
        }),
      });

      if (!response.ok) {
        throw new Error("Feedback endpoint nije prihvatio poruku.");
      }

      trackEvent("Poslat feedback", { props: { location: "header-modal" } });
      setSubmitState("success");
      setSubmitMessage("Poruka je poslata.");
      setSubject("");
      setMessage("");
      setPlayerName("");
    } catch {
      setSubmitState("error");
      setSubmitMessage("Slanje nije uspelo. Probaj ponovo za minut.");
    }
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Preskoči na sadržaj</a>
      <header className="topbar">
        <a className="brand" href="/">
          <span className="brand-mark">WE</span>
          <span>
            <strong>WarEra Trener</strong>
            <small>Vodič za rani razvoj</small>
          </span>
        </a>
        <nav className="utility-nav" aria-label="Sporedni linkovi">
          <HeaderSearch />
          <button
            type="button"
            className="utility-button"
            onClick={() => setToolsOpen(true)}
            ref={toolsTriggerRef}
            aria-haspopup="dialog"
          >
            Moje stvari
          </button>
          <div className={`api-key-inline ${apiKeyOpen ? "api-key-inline-open" : ""}`}>
            <button
              id="warera-api-key-trigger"
              type="button"
              className={`utility-icon-button ${apiKeySaved ? "utility-icon-button-active" : ""}`}
              onClick={toggleApiKey}
              aria-label={apiKeySaved ? "WarEra nalog je povezan" : "Poveži WarEra nalog"}
              aria-expanded={apiKeyOpen}
              aria-controls="warera-api-key-form"
              data-tooltip={
                apiKeySaved
                  ? "WarEra nalog je povezan"
                  : "Poveži WarEra nalog za automatsko učitavanje ličnih podataka."
              }
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M14.5 3a6.5 6.5 0 0 0-5.2 10.4L3 19.7V21h1.3l1.4-1.4 1.4 1.4 2.1-2.1-1.4-1.4 1.1-1.1a6.5 6.5 0 1 0 4.6-11.1Zm0 2.2a4.3 4.3 0 1 1 0 8.6 4.3 4.3 0 0 1 0-8.6Zm0 2a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Z" />
              </svg>
            </button>
            {apiKeyOpen ? (
              <form id="warera-api-key-form" className="api-key-form" onSubmit={handleApiKeySubmit}>
                <label className="sr-only" htmlFor="warera-api-key-input">
                  WarEra ključ za povezivanje
                </label>
                <input
                  id="warera-api-key-input"
                  className="text-input api-key-input"
                  type={apiKeyVisible ? "text" : "password"}
                  value={apiKeyValue}
                  onChange={(event) => {
                    setApiKeyValue(event.target.value);
                    if (apiKeyStatus) {
                      setApiKeyStatus("");
                    }
                  }}
                  placeholder="Nalepi WarEra ključ"
                  autoComplete="off"
                />
                <button type="button" className="utility-reveal-button" aria-pressed={apiKeyVisible} onClick={() => setApiKeyVisible((visible) => !visible)}>
                  {apiKeyVisible ? "Sakrij" : "Prikaži"}
                </button>
                <button type="submit" className="utility-save-button">
                  Sačuvaj
                </button>
                {apiKeyStatus ? (
                  <p className="api-key-status" role="status" aria-live="polite">
                    {apiKeyStatus}
                  </p>
                ) : null}
              </form>
            ) : null}
          </div>
          <button type="button" className="utility-button" onClick={openFeedback} ref={feedbackTriggerRef}>
            Komentar
          </button>
          <a
            href="https://e-srbija.org/"
            target="_blank"
            rel="noreferrer"
            onClick={() => trackEvent("Klik e-srbija", { props: { location: "header" } })}
            className="utility-icon-link utility-logo-link"
            aria-label="Zvanična stranica eSrbije"
            data-tooltip="Zvanična stranica eSrbije"
          >
            <img src="/favicon.ico" alt="" width="38" height="38" />
          </a>
          <a
            href="https://ko-fi.com/nfila"
            target="_blank"
            rel="noreferrer"
            onClick={() => trackEvent("Klik ko-fi", { props: { location: "header" } })}
            className="utility-icon-link utility-kofi-link"
            aria-label="Podržite rad trenera"
            data-tooltip="Podržite rad trenera"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5.5 7.5h10.2v5.8a5.2 5.2 0 0 1-5.2 5.2A5 5 0 0 1 5.5 13.5v-6Z" />
              <path d="M15.7 9.2h1.4a2.3 2.3 0 0 1 0 4.6h-1.4" />
              <path d="M10.6 13.8s-2.5-1.4-2.5-3c0-1.4 1.7-1.7 2.5-.5.8-1.2 2.5-.9 2.5.5 0 1.6-2.5 3-2.5 3Z" />
            </svg>
          </a>
        </nav>
      </header>
      <main id="main-content" className="page-frame" tabIndex={-1}>{children}</main>
      <footer className="site-footer">
        <p>
          Made By{" "}
          <a href="https://app.warera.io/user/696f63df2b85f46da385ad36" target="_blank" rel="noreferrer">
            Fila
          </a>
        </p>
        <nav aria-label="Informacije o treneru">
          <a href="/vodic">Vodič</a>
          <a href="/privatnost">Privatnost</a>
        </nav>
      </footer>

      {feedbackOpen ? (
          <dialog
            className="feedback-modal"
            ref={feedbackModalRef}
            aria-labelledby="feedback-title"
            onCancel={() => setFeedbackOpen(false)}
            onClick={(event) => {
              if (event.target === event.currentTarget) setFeedbackOpen(false);
            }}
          >
            <div className="feedback-header">
              <div>
                <p className="panel-kicker">Feedback</p>
              <h2 id="feedback-title">Pošalji komentar</h2>
              </div>
              <button type="button" className="feedback-close" onClick={() => setFeedbackOpen(false)} aria-label="Zatvori feedback">
                ×
              </button>
            </div>

            <form className="feedback-form" onSubmit={handleFeedbackSubmit} noValidate>
              <label className="field-label" htmlFor="feedback-subject">
                Tema
              </label>
              <input
                ref={feedbackSubjectRef}
                id="feedback-subject"
                className="text-input"
                value={subject}
                onChange={(event) => {
                  setSubject(event.target.value);
                  if (invalidFields.subject) setInvalidFields((fields) => ({ ...fields, subject: false }));
                }}
                  placeholder="Na primer: preporuka za firmu nije tačna"
                maxLength={120}
                required
                aria-invalid={invalidFields.subject}
                aria-describedby={invalidFields.subject ? "feedback-subject-error" : undefined}
              />
              {invalidFields.subject ? <p id="feedback-subject-error" className="field-error">Upiši temu poruke.</p> : null}

              <label className="field-label" htmlFor="feedback-message">
                Poruka
              </label>
              <textarea
                ref={feedbackMessageRef}
                id="feedback-message"
                className="text-area"
                value={message}
                onChange={(event) => {
                  setMessage(event.target.value);
                  if (invalidFields.message) setInvalidFields((fields) => ({ ...fields, message: false }));
                }}
                  placeholder="Napiši šta te je zbunilo ili gde je trener pogrešio."
                rows={6}
                maxLength={4000}
                required
                aria-invalid={invalidFields.message}
                aria-describedby={invalidFields.message ? "feedback-message-error" : undefined}
              />
              {invalidFields.message ? <p id="feedback-message-error" className="field-error">Upiši poruku.</p> : null}

              <label className="field-label" htmlFor="feedback-player">
                Ime u igri, opciono
              </label>
              <input
                id="feedback-player"
                className="text-input"
                value={playerName}
                onChange={(event) => setPlayerName(event.target.value)}
                placeholder="Na primer: Fila"
                maxLength={40}
              />

              {submitMessage ? (
                <p className={submitState === "success" ? "feedback-status ok" : "feedback-status error"} role={submitState === "success" ? "status" : "alert"}>
                  {submitMessage}
                </p>
              ) : null}

              <div className="feedback-actions">
                <button type="button" className="secondary-button" onClick={() => setFeedbackOpen(false)}>
                  Otkaži
                </button>
                <button type="submit" className="primary-button" disabled={submitState === "sending"}>
                  {submitState === "sending" ? "Šaljem..." : "Pošalji"}
                </button>
              </div>
            </form>
          </dialog>
      ) : null}

      {toolsOpen ? <ToolsDrawer onClose={() => setToolsOpen(false)} triggerRef={toolsTriggerRef} /> : null}
    </div>
  );
}
