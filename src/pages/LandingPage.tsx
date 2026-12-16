import { useState } from "react";
import type { FormEvent, KeyboardEvent, SyntheticEvent } from "react";
import { useUserSearchQuery } from "../api/warera/queries";
import { trackEvent } from "../lib/analytics";
import { useNavigate } from "../lib/router";
import { usePageMetadata } from "../lib/pageMetadata";
import { useDebouncedValue } from "../lib/useDebouncedValue";
import { Shell } from "../shared/Shell";
import { proxyImageUrl } from "../shared/format";

function hideBrokenAvatar(event: SyntheticEvent<HTMLImageElement>) {
  event.currentTarget.style.display = "none";
}

export function LandingPage() {
  usePageMetadata({
    title: "WarEra Trener",
    description: "Unesi WarEra ime i proveri koje ulaganje sada najviše pomaže tvom nalogu.",
    path: "/",
  });
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [activeResultIndex, setActiveResultIndex] = useState(-1);
  const debouncedUsername = useDebouncedValue(username, 350);
  const searchQuery = useUserSearchQuery(debouncedUsername);
  const showSearchResults = Boolean(searchQuery.data && searchQuery.data.length > 0);
  const activeResultId = showSearchResults && activeResultIndex >= 0 ? `landing-search-option-${activeResultIndex}` : undefined;

  function openUser(nextUsername: string, source: "submit" | "option") {
    trackEvent(source === "submit" ? "Pretraga igraca" : "Klik predlog igraca", {
      props: source === "submit" ? { source: "landing", queryLength: nextUsername.length } : { source: "landing" },
    });
    navigate(`/${encodeURIComponent(nextUsername)}`);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (showSearchResults && searchQuery.data && activeResultIndex >= 0) {
      openUser(searchQuery.data[activeResultIndex].username, "option");
      return;
    }

    const trimmed = username.trim();
    if (!trimmed) {
      return;
    }
    openUser(trimmed, "submit");
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!showSearchResults || !searchQuery.data) {
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveResultIndex((index) => (index + 1) % searchQuery.data.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveResultIndex((index) => (index <= 0 ? searchQuery.data.length - 1 : index - 1));
    } else if (event.key === "Enter" && activeResultIndex >= 0) {
      event.preventDefault();
      openUser(searchQuery.data[activeResultIndex].username, "option");
    } else if (event.key === "Escape") {
      setActiveResultIndex(-1);
    }
  }

  return (
    <Shell>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">WarEra Trener</p>
          <h1>Saznaj šta prvo da uradiš sa nalogom.</h1>
          <p className="hero-text">Unesi ime iz igre. Proveriću ti firme, veštine i novac, pa izdvojiti ono što se sada najviše isplati.</p>
        </div>
        <div className="search-panel search-panel-compact">
          <p className="panel-kicker">Pokreni trenera</p>
          <div className="search-panel-copy">
            <h2>Nađi svoj nalog.</h2>
            <p>Ukucaj isto ime koje koristiš u igri.</p>
          </div>
          <form onSubmit={handleSubmit} className="search-form">
            <label className="field-label" htmlFor="username">
              WarEra korisničko ime
            </label>
            <div className="search-input-wrap">
              <span className="search-icon" aria-hidden="true">
                ⌕
              </span>
              <input
                id="username"
                className="text-input search-input"
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value);
                  setActiveResultIndex(-1);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="Na primer: Fila"
                autoComplete="off"
                role="combobox"
                aria-expanded={showSearchResults}
                aria-controls="landing-search-results"
                aria-activedescendant={activeResultId}
                aria-autocomplete="list"
              />
            </div>
            <button type="submit" className="primary-button">
              Otvori plan
            </button>
          </form>
          <p className="search-panel-note">Ako nađem više sličnih imena, izabraćeš pravi nalog ispod.</p>
          <p className="sr-only" aria-live="polite">
            {showSearchResults ? `${searchQuery.data?.length ?? 0} pronađenih naloga.` : ""}
          </p>
          {showSearchResults && searchQuery.data ? (
            <div className="search-suggestions search-results-panel">
              <p className="micro-note">Pronađeni nalozi</p>
              <div className="search-result-list" id="landing-search-results" role="listbox">
                {searchQuery.data.map((user, index) => (
                  <button
                    key={user.userId}
                    id={`landing-search-option-${index}`}
                    type="button"
                    className="search-result-row"
                    role="option"
                    aria-selected={activeResultIndex === index}
                    onClick={() => {
                      openUser(user.username, "option");
                    }}
                    onMouseEnter={() => setActiveResultIndex(index)}
                  >
                    <span className="search-avatar" aria-hidden="true">
                      <span>{user.username.slice(0, 1).toUpperCase()}</span>
                      {user.avatarUrl ? <img src={proxyImageUrl(user.avatarUrl)} alt="" onError={hideBrokenAvatar} /> : null}
                    </span>
                    <span className="search-result-copy">
                      <strong>{user.username}</strong>
                      <small>{user.countryName ? `Nivo ${user.level} • ${user.countryName}` : `Nivo ${user.level}`}</small>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <section className="entry-strip">
        <article className="entry-card">
          <span className="entry-index">01</span>
          <div>
            <strong>Ukucaj ime iz igre</strong>
            <p>Ako pogrešiš neko slovo, ponudiću ti slične naloge.</p>
          </div>
        </article>
        <article className="entry-card">
          <span className="entry-index">02</span>
          <div>
            <strong>Prvo dobijaš jedan potez</strong>
            <p>Neću te zatrpati podacima. Prvo ću ti pokazati ono što sada najviše pomaže tvom nalogu.</p>
          </div>
        </article>
        <article className="entry-card">
          <span className="entry-index">03</span>
          <div>
            <strong>Vidiš zašto</strong>
            <p>Uz preporuku piše zašto je bitna i šta dolazi posle nje.</p>
          </div>
        </article>
      </section>

      <section className="overview-grid">
        <article className="overview-block">
          <h2>Šta trener gleda</h2>
          <p>Čita nivo, veštine, novac, firme, automatizaciju i skladište. Proverava i tržišne cene kada utiču na preporuku.</p>
        </article>
        <article className="overview-block">
          <h2>Šta dobijaš</h2>
          <p>Dobijaš jedan potez za sada, nekoliko narednih koraka i upozorenje kada bi kupovina samo usporila nalog.</p>
        </article>
        <article className="overview-block">
          <h2>Kako trener razmišlja</h2>
          <p>Na početku prednost imaju firme i automatizacija. Rat i skupa oprema mogu da sačekaju dok nalog ne počne redovno da zarađuje.</p>
        </article>
      </section>
    </Shell>
  );
}
