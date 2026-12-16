function openWarEraAccountInput() {
  const trigger = document.getElementById("warera-api-key-trigger") as HTMLButtonElement | null;
  if (!trigger) return;
  if (trigger.getAttribute("aria-expanded") !== "true") trigger.click();

  window.setTimeout(() => {
    const input = document.getElementById("warera-api-key-input") as HTMLInputElement | null;
    if (!input) return;
    input.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "center",
    });
    input.focus({ preventScroll: true });
  }, 50);
}

export function ConnectAccountGuide() {
  return (
    <details className="work-pay-account-guide">
      <summary>Kako da povežem nalog?</summary>
      <div className="work-pay-account-guide-body">
        <ol>
          <li>Otvori svoj profil u WarEra-i.</li>
          <li>
            Otvori <strong>Settings</strong> i skroluj do dna strane.
          </li>
          <li>
            Klikni „<strong>Create an API key</strong>", pa kopiraj generisani ključ.
          </li>
        </ol>
        <button type="button" onClick={openWarEraAccountInput}>
          Unesi kopirani ključ
        </button>
        <small>Ključ ostaje sačuvan samo u ovom browseru.</small>
      </div>
    </details>
  );
}
