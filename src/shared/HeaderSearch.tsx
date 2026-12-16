import { useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { useUserSearchQuery } from "../api/warera/queries";
import { trackEvent } from "../lib/analytics";
import { useDebouncedValue } from "../lib/useDebouncedValue";
import { useNavigate } from "../lib/router";

export function HeaderSearch() {
  const navigate = useNavigate();
  const [searchValue, setSearchValue] = useState("");
  const [activeResultIndex, setActiveResultIndex] = useState(-1);
  const debouncedSearchValue = useDebouncedValue(searchValue, 350);
  const searchQuery = useUserSearchQuery(debouncedSearchValue);
  const showSearchResults = Boolean(searchQuery.data && searchQuery.data.length > 0 && searchValue.trim().length >= 2);
  const activeResultId = showSearchResults && activeResultIndex >= 0 ? `header-search-option-${activeResultIndex}` : undefined;

  function submitSearch(username: string) {
    trackEvent("Pretraga igraca", { props: { source: "header", queryLength: username.length } });
    navigate(`/${encodeURIComponent(username)}`);
    setSearchValue("");
    setActiveResultIndex(-1);
  }

  function selectSuggestion(username: string) {
    trackEvent("Klik predlog igraca", { props: { source: "header" } });
    navigate(`/${encodeURIComponent(username)}`);
    setSearchValue("");
    setActiveResultIndex(-1);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (showSearchResults && searchQuery.data && activeResultIndex >= 0) {
      selectSuggestion(searchQuery.data[activeResultIndex].username);
      return;
    }

    const trimmed = searchValue.trim();
    if (!trimmed) {
      return;
    }
    submitSearch(trimmed);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!showSearchResults || !searchQuery.data) {
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveResultIndex((index) => (index + 1) % searchQuery.data!.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveResultIndex((index) => (index <= 0 ? searchQuery.data!.length - 1 : index - 1));
    } else if (event.key === "Enter" && activeResultIndex >= 0) {
      event.preventDefault();
      selectSuggestion(searchQuery.data[activeResultIndex].username);
    } else if (event.key === "Escape") {
      // Chrome clears input[type=search] on Escape, which would wipe the query and close the list;
      // Escape should only drop the highlight.
      event.preventDefault();
      setActiveResultIndex(-1);
    }
  }

  return (
    <div className="header-search">
      <form className="header-search-form" onSubmit={handleSubmit} role="search">
        <label className="sr-only" htmlFor="header-search-input">
          Proveri WarEra nalog
        </label>
        <input
          id="header-search-input"
          type="search"
          className="text-input header-search-input"
          value={searchValue}
          onChange={(event) => {
            setSearchValue(event.target.value);
            setActiveResultIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Proveri WarEra nalog"
          aria-label="Proveri WarEra nalog"
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showSearchResults}
          aria-controls="header-search-results"
          aria-activedescendant={activeResultId}
        />
      </form>
      {showSearchResults && searchQuery.data ? (
        <div className="header-search-results" id="header-search-results" role="listbox">
          {searchQuery.data.map((user, index) => (
            <button
              key={user.userId}
              id={`header-search-option-${index}`}
              type="button"
              className="header-search-result"
              role="option"
              aria-selected={activeResultIndex === index}
              onMouseEnter={() => setActiveResultIndex(index)}
              onClick={() => selectSuggestion(user.username)}
            >
              <strong>{user.username}</strong>
              <small>Nivo {user.level}</small>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
