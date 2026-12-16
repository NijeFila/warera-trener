import { useState } from "react";
import { formatGold } from "../formatGold";
import type { WealthPoint } from "../../../api/wealthHistory";
import type { PlayerProfile } from "../../../api/warera/types";

function wealthChartPoints(history: WealthPoint[], currentWealth: number): WealthPoint[] {
  if (history.length >= 4) {
    return history.slice(-14);
  }

  return [{ date: "danas", wealth: currentWealth, source: "local" }];
}

function buildSparklinePath(points: WealthPoint[], width: number, height: number) {
  if (points.length === 0) {
    return "";
  }

  const values = points.map((point) => point.wealth);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(max - min, 1);
  const step = points.length > 1 ? width / (points.length - 1) : width;
  const yPad = 12;

  return points
    .map((point, index) => {
      const x = index * step;
      const y = height - yPad - ((point.wealth - min) / range) * (height - yPad * 2);
      return `${index === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

function formatWealthPointDate(date: string) {
  if (date === "danas") {
    return "danas";
  }

  if (date.startsWith("-")) {
    return `pre ${date.slice(1)} dana`;
  }

  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return date;
  }

  return new Intl.DateTimeFormat("sr-Latn-RS", { day: "2-digit", month: "short" }).format(parsed);
}

function formatPointCount(count: number) {
  const pluralCategory = new Intl.PluralRules("sr-RS").select(count);
  const noun = pluralCategory === "one" ? "tačka" : pluralCategory === "few" ? "tačke" : "tačaka";
  return `${count} ${noun}`;
}

export function WealthSparkline({ history, wealth }: { history: WealthPoint[]; wealth?: PlayerProfile["wealth"] }) {
  const [activePointIndex, setActivePointIndex] = useState<number | null>(null);
  // No stored history is not zero wealth: fall back to the profile's current total.
  const totalWealth = history.at(-1)?.wealth ?? wealth?.total ?? 0;
  const points = wealthChartPoints(history, totalWealth);
  const path = buildSparklinePath(points, 520, 180);
  const fillPath = path ? `${path} L 520 180 L 0 180 Z` : "";
  const first = points[0]?.wealth ?? totalWealth;
  const last = points[points.length - 1]?.wealth ?? totalWealth;
  const delta = last - first;
  const hasWealthHistory = history.length >= 4;
  const deltaSign = delta > 0 ? "+" : delta < 0 ? "-" : "";
  const deltaAmount = `${deltaSign}${formatGold(Math.abs(delta))}`;
  const deltaLabel = hasWealthHistory ? "Promena" : "Danas";
  const deltaHelp = hasWealthHistory
    ? "Promena od prve do poslednje stvarne sačuvane tačke."
    : "Grafikon prikazuje samo stvarne tačke. Trend se pojavljuje kada se sačuvaju bar 4 dana istorije.";
  const values = points.map((point) => point.wealth);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(max - min, 1);
  const chartPoints = points.map((point, index) => {
    const x = points.length > 1 ? (index * 520) / (points.length - 1) : 520;
    const y = 180 - 12 - ((point.wealth - min) / range) * 156;

    return { ...point, x, y };
  });
  const activePoint = activePointIndex === null ? null : chartPoints[activePointIndex];
  const chartLabel = hasWealthHistory
    ? `Istorija vrednosti naloga od ${formatWealthPointDate(points[0]?.date ?? "danas")} do ${formatWealthPointDate(points.at(-1)?.date ?? "danas")}`
    : `Trenutni novac ${formatGold(totalWealth)}`;

  return (
    <section className="wealth-card" aria-label="Grafikon vrednosti naloga">
      <div className="wealth-card-head">
        <div>
          <p className="panel-kicker">Vrednost naloga</p>
          <strong>{formatGold(totalWealth)}</strong>
        </div>
        <span
          className={delta >= 0 ? "wealth-delta wealth-delta-up" : "wealth-delta wealth-delta-down"}
          tabIndex={0}
          aria-label={`${deltaLabel} vrednosti naloga ${deltaAmount}`}
          aria-describedby="wealth-delta-help"
        >
          <span className="wealth-delta-label">{deltaLabel}</span>
          <span>{deltaAmount}</span>
          <span className="wealth-delta-help" id="wealth-delta-help" role="tooltip">{deltaHelp}</span>
        </span>
      </div>
      <div className="wealth-chart-wrap">
        <div className="wealth-axis-labels" aria-hidden="true">
          <span>{formatGold(max)}</span>
          <span>{formatGold(min)}</span>
        </div>
        {!hasWealthHistory ? <p className="wealth-empty-state">Trend će se pojaviti kada se pronađu bar 4 stvarna dnevna zapisa.</p> : null}
        <svg className="wealth-chart" viewBox="0 0 520 180" role="img" aria-label={chartLabel}>
          <defs>
            <linearGradient id="wealth-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="oklch(72% 0.12 78 / 0.34)" />
              <stop offset="100%" stopColor="oklch(72% 0.12 78 / 0.02)" />
            </linearGradient>
          </defs>
          <g className="wealth-grid" aria-hidden="true">
            <line x1="0" x2="520" y1="36" y2="36" />
            <line x1="0" x2="520" y1="90" y2="90" />
            <line x1="0" x2="520" y1="144" y2="144" />
          </g>
          {activePoint ? <line className="wealth-active-line" x1={activePoint.x} x2={activePoint.x} y1="16" y2="168" /> : null}
          <path className="wealth-area" d={fillPath} />
          <path className="wealth-line" d={path} />
          {chartPoints.map((point, index) => {
            const isActive = activePointIndex === index;

            return (
              <g
                key={`${point.date}-${index}`}
                className={isActive ? "wealth-point wealth-point-active" : "wealth-point"}
                aria-hidden="true"
                onMouseEnter={() => setActivePointIndex(index)}
                onMouseLeave={() => setActivePointIndex(null)}
              >
                <circle className="wealth-hit-area" cx={point.x} cy={point.y} r="18" />
                <circle className="wealth-dot" cx={point.x} cy={point.y} r={index === chartPoints.length - 1 ? 4.8 : 3.2} />
              </g>
            );
          })}
        </svg>
        {activePoint ? (
          <div
            className="wealth-tooltip"
            data-edge={activePoint.x < 70 ? "start" : activePoint.x > 450 ? "end" : "middle"}
            data-y-edge={activePoint.y < 56 ? "top" : "middle"}
            style={{
              left: `${(activePoint.x / 520) * 100}%`,
              top: `${(activePoint.y / 180) * 100}%`,
            }}
          >
            <span>{formatWealthPointDate(activePoint.date)}</span>
            <strong>{formatGold(activePoint.wealth)}</strong>
          </div>
        ) : null}
      </div>
      <div className="wealth-card-foot">
        <span>{hasWealthHistory ? "istorija vrednosti" : "samo stvarni podaci"}</span>
        <span>{formatPointCount(points.length)}</span>
      </div>
      <dl className="sr-only">
        {points.map((point) => (
          <div key={point.date}>
            <dt>{formatWealthPointDate(point.date)}</dt>
            <dd>{formatGold(point.wealth)}</dd>
          </div>
        ))}
      </dl>
      <details className="wealth-breakdown-details">
        <summary>Detalji</summary>
        <div className="wealth-breakdown" aria-label="Sastav vrednosti naloga">
          <span>Keš {formatGold(wealth?.money ?? null)}</span>
          <span>Kompanije {formatGold(wealth?.companies ?? null)}</span>
          <span>Predmeti {formatGold(wealth?.items ?? null)}</span>
          <span>Oprema {formatGold(wealth ? wealth.equipments + wealth.weapons : null)}</span>
        </div>
      </details>
    </section>
  );
}
