import { usePageMetadata } from "../lib/pageMetadata";
import { Shell } from "../shared/Shell";

export function PrivacyPage() {
  usePageMetadata({
    title: "Privatnost | WarEra Trener",
    description: "Koje podatke WarEra Trener učitava, čuva lokalno i beleži radi rada aplikacije i osnovne statistike korišćenja.",
    path: "/privatnost",
  });
  return (
    <Shell>
      <article className="content-page privacy-page">
        <header className="content-page-hero"><p className="eyebrow">Privatnost</p><h1>Šta trener čuva</h1><p>Trener nema korisničke naloge. Većina ličnih podešavanja ostaje samo u tvom browseru.</p></header>
        <section className="content-section"><h2>Javni WarEra podaci</h2><p>Kada otvoriš profil, browser učitava javne podatke sa WarEra servisa. Server dopunjava wealth istoriju javnim podacima sa SpyWarEra servisa, a potvrđene dnevne zapise i istoriju javnih market cena čuva lokalno da grafikon ne nestane kada spoljni servis nije dostupan.</p></section>
        <section className="content-section"><h2>Lokalni podaci</h2><p>Ciljevi, beleške, lekcije, podsetnici, sačuvani profili i opcioni WarEra ključ čuvaju se u lokalnom skladištu browsera. Ključ se šalje samo WarEra servisu i namerno se ne uključuje u kopiju podataka.</p></section>
        <section className="content-section"><h2>Statistika korišćenja</h2><p>Plausible beleži posete bez query parametara i hash-a; sva personalizovana profilna odredišta šalju se kao anonimna ruta <code>/profil</code>, bez imena igrača. Server vodi ograničen zbir potvrđenih profila: WarEra ID, javno ime, nivo, broj firmi, vreme prve i poslednje posete i ukupan broj otvaranja.</p></section>
        <section className="content-section"><h2>Zadržavanje i brisanje</h2><p>Istorija ekonomije čuva se najviše 90 dana po profilu, market istorija najviše 365 dana, a statistika profila najviše 2.000 skoro korišćenih profila. Lokalne podatke brišeš kroz podešavanja browsera.</p></section>
        <section className="content-section"><h2>Kontakt</h2><p>Za pitanje ili zahtev pošalji komentar kroz dugme u zaglavlju ili piši na feedback@e-srbija.org.</p></section>
      </article>
    </Shell>
  );
}
