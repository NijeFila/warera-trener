import { Component, type ErrorInfo, type ReactNode } from "react";

export function clearTrainerWorkspaceStorage(storage: Storage) {
  const keys: string[] = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key?.startsWith("warera-trener-") && key !== "warera-trener-api-key") keys.push(key);
  }
  keys.forEach((key) => storage.removeItem(key));
  return keys.length;
}

export class AppErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[trainer] interface recovery boundary", error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main id="main-content" className="recovery-panel" tabIndex={-1}>
        <p className="eyebrow">Oporavak podataka</p>
        <h1>Sačuvani podaci ne mogu da se učitaju</h1>
        <p>API ključ je bezbedan. Možeš da obrišeš samo lokalne ciljeve, beleške i kopije radnog prostora, pa ponovo otvoriš trener.</p>
        <button
          type="button"
          className="primary-button"
          onClick={() => {
            clearTrainerWorkspaceStorage(window.localStorage);
            window.location.reload();
          }}
        >
          Očisti lokalni radni prostor
        </button>
      </main>
    );
  }
}
