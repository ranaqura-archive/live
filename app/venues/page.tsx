import type { Metadata } from "next";
import Link from "next/link";
import { listVenues } from "@/lib/db";
import { GamePanel } from "@/components/ui/GamePanel";
import { SectionHeading } from "@/components/ui/SectionHeading";

export const metadata: Metadata = { title: "会場" };

export default async function VenuesPage() {
  const venues = await listVenues();
  const groups = new Map<string, typeof venues>();
  for (const v of venues) {
    const key = v.prefecture || "その他";
    groups.set(key, [...(groups.get(key) ?? []), v]);
  }

  return (
    <>
      <SectionHeading title="会場" en="MAP" accent={2} />
      <p className="mb-6 text-sm font-semibold text-ink-soft">
        ラナキュラが出演した会場の一覧です。会場をクリックすると開催履歴を見られます。
      </p>
      {venues.length === 0 ? (
        <GamePanel className="p-8 text-center text-sm font-semibold text-ink-soft">会場はまだ登録されていません</GamePanel>
      ) : (
        <div className="space-y-6">
          {[...groups.entries()].map(([prefecture, list]) => (
            <section key={prefecture}>
              <h3 className="pixel mb-2 text-sm text-ink-soft">{prefecture}</h3>
              <GamePanel tone="mint" className="divide-y-2 divide-mint/60">
                {list.map((v) => (
                  <Link
                    key={v.id}
                    href={`/venues/${v.id}`}
                    className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3 transition hover:bg-mint/50 focus-visible:outline-4 focus-visible:outline-mc-yellow"
                  >
                    <span>
                      <span className="font-extrabold">{v.name}</span>
                      {v.city && <span className="ml-2 text-xs font-semibold text-ink-muted">{v.city}</span>}
                    </span>
                    <span className="pixel text-xs text-ink-soft">
                      {v.capacity ? `CAP ${v.capacity} / ` : ""}
                      {v.event_count} EVENTS
                    </span>
                  </Link>
                ))}
              </GamePanel>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
