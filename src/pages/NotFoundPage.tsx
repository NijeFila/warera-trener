import { usePageMetadata } from "../lib/pageMetadata";
import { Shell } from "../shared/Shell";

export function NotFoundPage() {
  usePageMetadata({ title: "Stranica nije pronađena | WarEra Trener", description: "Tražena stranica ne postoji.", path: window.location.pathname, robots: "noindex,follow" });
  return <Shell><section className="status-panel error-panel" role="alert"><h1>Stranica nije pronađena</h1><p>Proveri adresu ili se vrati na početnu stranu.</p><a className="primary-button" href="/">Početna strana</a></section></Shell>;
}
