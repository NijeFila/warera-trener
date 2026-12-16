import { useWorkforceQuery } from "../../../api/warera/queries";
import { summarizeWorkforce } from "../../../domain/workforce";
import type { WorkforceIssueKind } from "../../../domain/workforce";
import { useHasWarEraApiKey } from "../../../lib/useWarEraApiKey";
import type { PlayerProfile } from "../../../api/warera/types";
import { describeWorkforceIssue } from "./workforceCopy";

const URGENT: WorkforceIssueKind[] = ["brokenTool", "quitRisk", "retiring", "idle"];

function UrgentWorkforceIssue({ profile, onOpenEconomy }: { profile: PlayerProfile; onOpenEconomy: () => void }) {
  const query = useWorkforceQuery(profile, true);
  if (!query.data) return null;

  const urgent = summarizeWorkforce(query.data, null).issues.filter((issue) => URGENT.includes(issue.kind));
  if (urgent.length === 0) return null;

  const copy = describeWorkforceIssue(urgent[0]);
  return (
    <div className="trainer-warning" role="status">
      <strong>Zaposleni: {copy.title.charAt(0).toLowerCase() + copy.title.slice(1)}</strong>
      <p>
        {copy.body}
        {urgent.length > 1 ? ` Još ${urgent.length - 1} ${urgent.length - 1 === 1 ? "stvar čeka" : "stvari čeka"} na Ekonomiji.` : ""}
      </p>
      <button type="button" className="secondary-button" onClick={onOpenEconomy}>
        Otvori zaposlene
      </button>
    </div>
  );
}

export function WorkforceNudge({ profile, onOpenEconomy }: { profile: PlayerProfile; onOpenEconomy: () => void }) {
  const hasKey = useHasWarEraApiKey();
  if (!hasKey || profile.companies.length === 0) return null;
  return <UrgentWorkforceIssue profile={profile} onOpenEconomy={onOpenEconomy} />;
}
