import { PROPOSAL_STATUS_LABELS, type ProposalStatus } from "@/lib/types";

const STYLES: Record<ProposalStatus, string> = {
  pending: "border-cream-deep bg-cream text-ink",
  approved: "border-mint-deep bg-mint text-ink",
  rejected: "border-candy-deep bg-candy text-ink",
};

export function StatusBadge({ status, className = "" }: { status: ProposalStatus; className?: string }) {
  return (
    <span
      className={`pixel inline-flex items-center gap-1.5 rounded-full border-2 px-2.5 py-0.5 text-xs ${STYLES[status]} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {PROPOSAL_STATUS_LABELS[status]}
    </span>
  );
}
