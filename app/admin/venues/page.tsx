import type { Metadata } from "next";
import Link from "next/link";
import { listVenues } from "@/lib/db";
import { GamePanel } from "@/components/ui/GamePanel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Flash } from "@/components/admin/Form";
import { ConfirmForm } from "@/components/admin/ConfirmForm";
import { VenueForm } from "@/components/admin/VenueForm";
import { deleteVenueAction } from "./actions";

export const metadata: Metadata = { title: "会場管理" };

export default async function AdminVenuesPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const sp = await searchParams;
  const venues = await listVenues();

  return (
    <>
      <SectionHeading title="会場管理" en="MAP" accent={2} />
      <Flash code={sp.ok} />

      <details className="game-panel border-mint-deep p-5 sm:p-6" open={venues.length === 0}>
        <summary className="cursor-pointer text-base font-black">＋ 会場を新規登録</summary>
        <div className="mt-4">
          <VenueForm />
        </div>
      </details>

      <div className="mt-6 space-y-3">
        {venues.map((v) => (
          <GamePanel key={v.id} tone="mint" className="p-4 sm:p-5">
            <details id={`venue-${v.id}`}>
              <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 list-none [&::-webkit-details-marker]:hidden">
                <div>
                <p className="text-base font-black">
                  {v.name}
                  <span className="pixel ml-2 text-xs font-normal text-ink-muted">{v.event_count} EVENTS</span>
                </p>
                <p className="mt-0.5 text-xs font-semibold text-ink-soft">
                  {[v.prefecture, v.city, v.address].filter(Boolean).join(" ") || "所在地 未登録"}
                  {v.capacity ? ` ・ キャパ ${v.capacity}` : ""}
                </p>
                </div>
                <span className="pixel text-xs text-mint-deep">EDIT ▾</span>
              </summary>
              <div className="mt-4 border-t-2 border-dashed border-mint pt-4">
                <VenueForm venue={v} />
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <ConfirmForm action={deleteVenueAction} message={`会場「${v.name}」を削除しますか？`} className="inline">
                    <input type="hidden" name="id" value={v.id} />
                    <button type="submit" className="btn-game bg-white px-4 py-2 text-sm text-candy-deep [--btn-ring:var(--color-candy-deep)] hover:bg-candy">
                      この会場を削除
                    </button>
                  </ConfirmForm>
                  {v.event_count > 0 && <span className="text-xs font-semibold text-ink-muted">イベントが登録済みのため削除できません</span>}
                </div>
              </div>
            </details>
          </GamePanel>
        ))}
      </div>

      <p className="mt-6 text-right">
        <Link href="/admin/events/new" className="pixel text-xs text-lav-deep hover:underline">
          次へ：イベントを登録 ▶
        </Link>
      </p>
    </>
  );
}
