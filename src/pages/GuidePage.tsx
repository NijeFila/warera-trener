import {
  beginnerMistakes,
  betterMoves,
  buildCostRoadmap,
  economyLoop,
  faqCards,
  gearNotes,
  homeAndTaxes,
  incomeSources,
  missionFocus,
  ppFormulas,
  quickIntro,
  skillBasics,
  warNotes,
  whatsNew,
} from "../content/guide";
import { usePricesQuery, useRulesQuery } from "../api/warera/queries";
import { buildEconomyAssumptions } from "../domain/trainer/recommend";
import { usePageMetadata } from "../lib/pageMetadata";
import { Shell } from "../shared/Shell";
import { GuideLessons } from "./guide/GuideLessons";
import { formatGold } from "./trainer/formatGold";

const sections = [
  { id: "novo", title: "Šta je novo u v0.28", points: whatsNew },
  { id: "osnove", title: "Kako da postaviš nov nalog", points: quickIntro },
  { id: "misije", title: "Misije i otključavanje marketa", points: missionFocus },
  { id: "ekonomija", title: "Prvih šest firmi", points: economyLoop },
  { id: "vestine", title: "Ekonomske veštine", points: skillBasics },
  { id: "greske", title: "Greške koje usporavaju nalog", points: beginnerMistakes },
  { id: "potezi", title: "Bolji potezi kada zapneš", points: betterMoves },
  { id: "zarada", title: "Odakle zlato dolazi", points: incomeSources },
  { id: "drzava", title: "Matična regija, porezi i vlada", points: homeAndTaxes },
  { id: "rat", title: "Pilula, bonusi i ritam", points: warNotes },
  { id: "oprema", title: "Šta vredi juriti", points: gearNotes },
];

const economyAssumptions = buildEconomyAssumptions();

export function GuidePage() {
  usePageMetadata({
    title: "WarEra vodič za početnike | WarEra Trener",
    description: "Jasan WarEra vodič za v0.28: misije, samostalni rad, zaposleni, prve firme, automatizacija, ekonomske veštine i najčešće početničke greške.",
    path: "/vodic",
  });

  const rulesQuery = useRulesQuery();
  const pricesQuery = usePricesQuery();
  const roadmap = rulesQuery.data && pricesQuery.data ? buildCostRoadmap(rulesQuery.data, pricesQuery.data) : null;

  return (
    <Shell>
      <article className="content-page guide-page">
        <header className="content-page-hero">
          <p className="eyebrow">Vodič za početnike</p>
          <h1>Postavi ekonomiju bez lutanja</h1>
          <p>Prvo završi misije, troši energiju na samostalni rad i napravi lanac gvožđa i čelika. Trener zatim prilagođava sledeći potez tvom profilu.</p>
          <a className="primary-button" href="/">Proveri svoj profil</a>
        </header>

        <nav className="content-index" aria-label="Poglavlja vodiča">
          {sections.map((section) => <a key={section.id} href={`#${section.id}`}>{section.title}</a>)}
          <a href="#formule">Formule</a>
          <a href="#eko-ruta">Eko ruta</a>
          <a href="#lekcije">Dnevne lekcije</a>
          <a href="#pitanja">Česta pitanja</a>
        </nav>

        {sections.map((section) => (
          <section key={section.id} id={section.id} className="content-section" aria-labelledby={`${section.id}-title`}>
            <h2 id={`${section.id}-title`}>{section.title}</h2>
            <div className="content-points">
              {section.points.map((point) => <article key={point.title}><h3>{point.title}</h3><p>{point.body}</p></article>)}
            </div>
          </section>
        ))}

        <section id="formule" className="content-section" aria-labelledby="formule-title">
          <h2 id="formule-title">Formule koje koristi trener</h2>
          <div className="formula-list">
            {ppFormulas.map((formula) => <article key={formula.title}><h3>{formula.title}</h3><code>{formula.formula}</code><p>{formula.example}</p></article>)}
          </div>
          <details className="economy-details">
            <summary>
              <span className="eyebrow">Napredni obračun</span>
              <strong>Kako je procena izračunata</strong>
            </summary>
            <div className="economy-formula-list">
              {economyAssumptions.map((item) => (
                <article key={item.label} className="economy-formula-card">
                  <strong>{item.label}</strong>
                  <code>{item.formula}</code>
                  <p>{item.note}</p>
                </article>
              ))}
            </div>
          </details>
        </section>

        <section id="eko-ruta" className="content-section" aria-labelledby="eko-ruta-title">
          <h2 id="eko-ruta-title">Trošak i dobitak svakog koraka</h2>
          <p>
            Ovaj redosled je za dugoročni eko nalog koji otključava nova mesta za firme čim postanu dostupna. Ako ideš u ratnu granu ili nemaš slobodno mesto,
            prvo zatvori najslabiji AE u trenutnom bloku.
          </p>
          {roadmap ? (
            <>
              <div className="roadmap-verification" aria-label="Izvori roadmap proračuna">
                <span><strong>Troškovi</strong> iz aktuelnih WarEra pravila</span>
                <span><strong>Učinak</strong> svaki AE nivo dodaje 24 PP/dan, break room jedno mesto za zaposlenog</span>
                <span><strong>Današnje cene</strong> beton {formatGold(pricesQuery.data!.concrete)} · čelik {formatGold(pricesQuery.data!.steel)}</span>
              </div>
              <p className="roadmap-source-note">
                Redosled prati početni plan koji koristi zajednica. Pri svakom učitavanju ponovo računam troškove iz trenutnih pravila i cena.
              </p>
              <p className="roadmap-action-note">
                <strong>Šta znači „potez“?</strong> Jedna konkretna kupovina: izgradnja jedne firme ili podizanje jedne firme za jedan AE nivo.
                Primer: nova firma odmah do AE3 ima 3 poteza: izgradnja, AE2 i AE3.
              </p>
              <div className="table-wrap">
                <table className="guide-table">
                  <thead>
                    <tr>
                      <th>Korak</th>
                      <th>Faza</th>
                      <th>Akcija</th>
                      <th>Beton</th>
                      <th>Čelik</th>
                      <th>Potezi</th>
                      <th>+PP/dan</th>
                      <th>Procena</th>
                      <th>G po +PP/dan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {roadmap.map((row) => (
                      <tr key={row.step}>
                        <td>{row.step}</td>
                        <td><span className="roadmap-phase">{row.phase}</span></td>
                        <td>{row.action}</td>
                        <td>{row.concreteCost || "–"}</td>
                        <td>{row.steelCost || "–"}</td>
                        <td>{row.investmentActions}</td>
                        <td>{row.employeeSlotsGain ? `+${row.employeeSlotsGain} mesta` : `+${row.dailyPpGain}`}</td>
                        <td>{formatGold(row.estimatedGold)}</td>
                        <td>{row.goldPerDailyPp === null ? "n/a" : formatGold(row.goldPerDailyPp)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <p className="guide-note">
              {rulesQuery.isError || pricesQuery.isError
                ? "Tabela trenutno nije dostupna jer pravila ili cene nisu učitane. Osveži stranicu kasnije."
                : "Učitavam tabelu troškova…"}
            </p>
          )}
        </section>

        <section id="lekcije" className="content-section" aria-labelledby="lekcije-title">
          <h2 id="lekcije-title">Dnevne lekcije i kviz</h2>
          <GuideLessons />
        </section>

        <section id="pitanja" className="content-section" aria-labelledby="pitanja-title">
          <h2 id="pitanja-title">Česta pitanja</h2>
          <div className="faq-list">
            {faqCards.map((item) => <details key={item.title} name="guide-faq"><summary>{item.title}</summary><p>{item.body}</p></details>)}
          </div>
        </section>

        <footer className="content-byline">
          <strong>Autor: Fila</strong>
          <span>Ažurirano 16. decembra 2026, za WarEra v0.28.6.</span>
          <p>Saveti su zasnovani na javnim WarEra pravilima i praktičnom early-game razvoju. Cene i pravila u igri mogu da se promene, zato trener koristi trenutne podatke kada otvoriš profil.</p>
        </footer>
      </article>
    </Shell>
  );
}
