import type { Metadata } from "next";
import { listRequests, requestStatusCounts } from "@/lib/db";
import { REQUEST_CATEGORY_LABELS, REQUEST_STATUSES, REQUEST_STATUS_LABELS, type RequestStatus } from "@/lib/types";
import { formatDateTimeJST } from "@/lib/format";
import { GamePanel } from "@/components/ui/GamePanel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { StatusTab } from "@/components/admin/StatusTabs";
import { RequestStatusButton } from "@/components/admin/RequestStatusButton";

export const metadata: Metadata = { title: "ご要望・誤りの報告" };

/** Category chip colours (pixel badge). */
const CATEGORY_STYLES: Record<keyof typeof REQUEST_CATEGORY_LABELS, string> = {
  request: "border-lav-deep bg-lav text-ink",
  report: "border-candy-deep bg-candy text-ink",
  other: "border-cream-deep bg-cream text-ink",
};

export default async function AdminRequestsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const status = (REQUEST_STATUSES as readonly string[]).includes(sp.status as RequestStatus)
    ? (sp.status as RequestStatus)
    : undefined;
  const [requests, counts] = await Promise.all([listRequests(status), requestStatusCounts()]);

  return (
    <>
      <SectionHeading title="ご要望・誤りの報告" en="INBOX" accent={2} />
      <div className="mb-4 flex flex-wrap gap-2">
        <StatusTab href="/admin/requests" label="すべて" count={counts.all} active={status === undefined} />
        {REQUEST_STATUSES.map((s) => (
          <StatusTab
            key={s}
            href={`/admin/requests?status=${s}`}
            label={REQUEST_STATUS_LABELS[s]}
            count={counts[s]}
            active={status === s}
          />
        ))}
      </div>

      {requests.length > 0 ? (
        <GamePanel tone="lav" className="divide-y-2 divide-lav/60">
          {requests.map((r) => (
            <article key={r.id} className="px-4 py-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="pixel text-ink-soft">#{r.id}</span>
                <span className={`pixel rounded-full border-2 border-white px-2 py-0.5 text-[10px] ${CATEGORY_STYLES[r.category]}`}>
                  {REQUEST_CATEGORY_LABELS[r.category] ?? r.category}
                </span>
                {r.status === "done" && <span className="pixel rounded-full border-2 border-white bg-mint px-2 py-0.5 text-[10px] text-ink">対応済み</span>}
                <span className="text-ink-muted">･ {r.submitter_name ?? "匿名"} ･ {formatDateTimeJST(r.created_at)}</span>
              </div>
              {r.page_url && (
                <p className="mt-1 truncate text-xs font-semibold text-ink-soft">
                  対象: {/^https?:\/\//.test(r.page_url) ? <a href={r.page_url} target="_blank" rel="noreferrer noopener" className="text-aqua-deep hover:underline">{r.page_url}</a> : r.page_url}
                </p>
              )}
              <p className={`mt-2 whitespace-pre-wrap break-words text-sm font-semibold ${r.status === "done" ? "text-ink-muted line-through" : ""}`}>
                {r.body}
              </p>
              <div className="mt-3">
                <RequestStatusButton id={r.id} status={r.status} />
              </div>
            </article>
          ))}
        </GamePanel>
      ) : (
        <GamePanel className="p-8 text-center text-sm font-semibold text-ink-soft">送信はありません</GamePanel>
      )}
    </>
  );
}
