import type { Metadata } from "next";
import Link from "next/link";
import { listAllAppearances, listSongs } from "@/lib/db";
import { GamePanel } from "@/components/ui/GamePanel";
import { GameButton } from "@/components/ui/GameButton";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ProposalForm, type PickerEntry } from "@/components/propose/ProposalForm";
import { ProposeTabs } from "@/components/propose/ProposeTabs";

export const metadata: Metadata = { title: "セットリストを申請" };

export default async function ProposePage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; event?: string; appearance?: string }>;
}) {
  const sp = await searchParams;
  const num = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : undefined);
  const defaultAppearanceId = num(sp.appearance);
  const defaultEventId = num(sp.event);

  if (sp.done) {
    return (
      <>
        <SectionHeading title="セットリストを申請" en="SUBMIT" accent={5} />
        <ProposeTabs active="setlist" />
        <GamePanel tone="mint" className="pop-in mx-auto max-w-xl p-8 text-center sm:p-10">
          <p className="pixel text-2xl text-mint-deep">ACCEPTED!</p>
          <h1 className="mt-3 text-xl font-black">申請を受け付けました</h1>
          <p className="mt-3 text-sm font-semibold text-ink-soft">
            ご協力ありがとうございます！管理者が内容を確認し、承認するとイベントページにセットリストが公開されます。
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <GameButton href="/events" tone="secondary">
              QUEST LOG へ
            </GameButton>
            <GameButton href="/propose" tone="secondary">
              続けて申請する
            </GameButton>
          </div>
        </GamePanel>
      </>
    );
  }

  const [allAppearances, songs] = await Promise.all([listAllAppearances(), listSongs()]);
  // その他 (オフ会, 特典会, …) has no setlist to propose.
  const appearances = allAppearances.filter((a) => a.event.event_type !== "other");
  const countPerEvent = new Map<number, number>();
  for (const a of appearances) countPerEvent.set(a.event_id, (countPerEvent.get(a.event_id) ?? 0) + 1);
  const entries: PickerEntry[] = appearances.map((a) => ({
    appearanceId: a.id,
    eventId: a.event_id,
    eventTitle: a.event.title,
    venue: a.event.venue_name,
    date: a.event_date,
    label: a.label,
    multiple: (countPerEvent.get(a.event_id) ?? 0) > 1,
    minutes: a.stage_minutes,
    stageVenue: a.stage_venue_name,
  }));

  return (
    <>
      <SectionHeading title="セットリストを申請" en="SUBMIT" accent={5} />
      <ProposeTabs active="setlist" />
      <p className="mb-6 text-sm font-semibold text-ink-soft">
        現地で聴いた曲順を教えてください。ログイン不要・匿名で申請できます。
      </p>
      {entries.length === 0 ? (
        <GamePanel className="p-8 text-center text-sm font-semibold text-ink-soft">
          申請先のライブがまだ登録されていません。
          <Link href="/" className="ml-1 font-extrabold text-candy-deep underline decoration-wavy underline-offset-4">
            ホームへ戻る
          </Link>
        </GamePanel>
      ) : (
        <GamePanel tone="candy" className="p-5 sm:p-7">
          <ProposalForm
            entries={entries}
            songs={songs.map((s) => s.title)}
            defaultAppearanceId={defaultAppearanceId}
            defaultEventId={defaultEventId}
          />
        </GamePanel>
      )}
    </>
  );
}
