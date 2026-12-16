export type Fact = { key: string; label: string; value: string; consequence: string | null };

export function FactRows({ facts }: { facts: Fact[] }) {
  return (
    <dl className="fact-rows">
      {facts.map((fact) => (
        <div key={fact.key} className="fact-row">
          <dt>{fact.label}</dt>
          <dd>
            <strong>{fact.value}</strong>
            {fact.consequence ? <span>{fact.consequence}</span> : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}
