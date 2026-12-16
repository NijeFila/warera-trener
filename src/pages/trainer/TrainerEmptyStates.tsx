import { proxyImageUrl } from "../../shared/format";
import type { UserSearchPreview } from "../../api/warera/types";

export function TrainerError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <section className="trainer-card trainer-state" role="alert">
      <p>{message}</p>
      <button type="button" className="secondary-button" onClick={onRetry}>Probaj ponovo</button>
    </section>
  );
}

export function TrainerNotFound({
  username,
  suggestions,
  onSelect,
}: {
  username: string;
  suggestions: UserSearchPreview[];
  onSelect: (username: string) => void;
}) {
  return (
    <section className="trainer-card trainer-state" role="alert">
      <p>Nisam našao nalog <strong>{username}</strong>. Izaberi slično ime ili proveri kako si ga napisao.</p>
      {suggestions.length > 0 ? (
        <ul className="suggestion-list">
          {suggestions.map((user) => (
            <li key={user.userId}>
              <button type="button" onClick={() => onSelect(user.username)}>
                <span className="suggestion-avatar" aria-hidden="true">
                  <span>{user.username.slice(0, 1).toUpperCase()}</span>
                  {user.avatarUrl ? <img src={proxyImageUrl(user.avatarUrl)} alt="" /> : null}
                </span>
                <span>
                  <strong>{user.username}</strong>
                  <small>{user.countryName ? `Nivo ${user.level} • ${user.countryName}` : `Nivo ${user.level}`}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
