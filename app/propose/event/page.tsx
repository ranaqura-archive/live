import type { Metadata } from "next";
import Link from "next/link";
import { listVenues } from "@/lib/db";
import { GamePanel } from "@/components/ui/GamePanel";
import { GameButton } from "@/components/ui/GameButton";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { EventProposalForm } from "@/components/propose/EventProposalForm";
import { ProposeTabs } from "@/components/propose/ProposeTabs";

export const metadata: Metadata = { title: "イベント情報を申請" };

export default async function ProposeEventPage({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  const sp = await searchParams;

  if (sp.done) {
    return (
      <>
        <SectionHeading title="イベント情報を申請" en="SUBMIT" accent={5} />
        <ProposeTabs active="event" />
        <GamePanel tone="mint" className="pop-in mx-auto max-w-xl p-8 text-center sm:p-10">
          <p className="pixel text-2xl text-mint-deep">ACCEPTED!</p>
          <h1 className="mt-3 text-xl font-black">申請を受け付けました</h1>
          <p className="mt-3 text-sm font-semibold text-ink-soft">
            ご協力ありがとうございます！管理者が内容を確認し、承認するとイベントが登録されます。登録後はセットリストも申請できるようになります。
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <GameButton href="/events" tone="secondary">
              QUEST LOG へ
            </GameButton>
            <GameButton href="/propose/event" tone="secondary">
              続けて申請する
            </GameButton>
          </div>
        </GamePanel>
      </>
    );
  }

  const venues = await listVenues();
  return (
    <>
      <SectionHeading title="イベント情報を申請" en="SUBMIT" accent={5} />
      <ProposeTabs active="event" />
      <p className="mb-6 text-sm font-semibold text-ink-soft">
        まだ登録されていないライブや、イベントの情報（会場・持ち時間など）をお知らせください。ログイン不要・匿名で申請できます。セットリストは、イベント登録後に「セットリスト」のフォームから申請してください。
      </p>
      <GamePanel tone="mint" className="p-5 sm:p-7">
        <EventProposalForm venues={venues.map((v) => ({ name: v.name, prefecture: v.prefecture }))} />
      </GamePanel>
    </>
  );
}
