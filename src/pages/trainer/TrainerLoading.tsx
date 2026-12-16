import { useEffect, useState } from "react";

// Progress comes from real per-source readiness, never a timer-driven percentage. The animation
// respects prefers-reduced-motion (see .trainer-loading-workshop in src/index.css).
export function TrainerLoading({
  username,
  profileReady,
  pricesReady,
  rulesReady,
  datesReady,
}: {
  username: string;
  profileReady: boolean;
  pricesReady: boolean;
  rulesReady: boolean;
  datesReady: boolean;
}) {
  const [tipIndex, setTipIndex] = useState(0);
  const stages = [
    { label: "Profil", ready: profileReady },
    { label: "Pravila igre", ready: rulesReady },
    { label: "Tržišne cene", ready: pricesReady },
    { label: "Reset vremena", ready: datesReady },
  ];
  const completedStages = stages.filter((stage) => stage.ready).length;
  const tips = [
    "Na početku čuvaj keš za firmu ili unapređenje koje ti stvarno treba.",
    "Upoređujem ti firme, automatizaciju i skill poene.",
    "Cene sa marketa mogu da promene redosled sledećih poteza.",
  ];
  const supportReady = pricesReady && rulesReady && datesReady;
  const headline = !profileReady
    ? `Učitavam profil za ${username}`
    : !supportReady
      ? "Profil je stigao, još proveravam ostalo"
      : "Sklapam završni plan";
  const body = !profileReady
    ? "Dovlačim podatke o nivou, firmama i veštinama. Nekad im treba malo duže da stignu."
    : !supportReady
      ? "Još proveravam tržište, pravila igre i tajmere."
      : "Još trenutak, biram šta ti se sada najviše isplati.";

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTipIndex((current) => (current + 1) % tips.length);
    }, 3600);

    return () => window.clearInterval(timer);
  }, [tips.length]);

  return (
    <section className="trainer-loading-workshop" aria-live="polite" aria-busy="true">
      <div className="loading-workshop-scene" aria-hidden="true">
        <div className="loading-scene-heading">
          <span className="loading-scene-label">TRENER RADIONICA</span>
          <span className="loading-scene-running"><i />RADI</span>
        </div>
        <div className="loading-crane">
          <span className="loading-crane-rail" />
          <span className="loading-crane-carriage">
            <span className="loading-crane-trolley" />
            <span className="loading-crane-cable" />
            <span className="loading-profile-crate">
              <strong>{username.slice(0, 1).toUpperCase()}</strong>
              <small>PROFIL</small>
            </span>
          </span>
        </div>
        <div className="loading-scanner"><span /></div>
        <div className="loading-data-stream"><i /><i /><i /></div>
        <div className="loading-conveyor">
          <span /><span /><span /><span /><span />
        </div>
        <div className="loading-plan-sheet">
          <span className="loading-plan-pin" />
          <i /><i /><i />
          <b>✓</b>
        </div>
        <div className="loading-scene-legend">
          <span>01 PROFIL</span>
          <span>02 ANALIZA</span>
          <span>03 PLAN</span>
        </div>
      </div>

      <div className="loading-workshop-copy">
        <p className="loading-kicker">Pregledam tvoj nalog</p>
        <h2>{headline}</h2>
        <p>{body}</p>

        <div className="loading-real-progress" aria-label={`${completedStages} od ${stages.length} izvora je učitano`}>
          <div>
            <strong>Podaci stižu</strong>
            <span>{completedStages}/{stages.length}</span>
          </div>
          <ul>
            {stages.map((stage) => (
              <li key={stage.label} className={stage.ready ? "done" : "waiting"}>
                <span aria-hidden="true">{stage.ready ? "✓" : ""}</span>
                <strong>{stage.label}</strong>
                <small>{stage.ready ? "spremno" : "čekam"}</small>
              </li>
            ))}
          </ul>
        </div>

        <div className="loading-tip" aria-hidden="true">
          <span>Dok čekaš</span>
          <p key={tipIndex}>{tips[tipIndex]}</p>
        </div>
      </div>
    </section>
  );
}
