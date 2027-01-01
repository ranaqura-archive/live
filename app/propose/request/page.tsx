import type { Metadata } from "next";
import { GamePanel } from "@/components/ui/GamePanel";
import { GameButton } from "@/components/ui/GameButton";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { RequestForm } from "@/components/propose/RequestForm";
import { ProposeTabs } from "@/components/propose/ProposeTabs";

export const metadata: Metadata = { title: "ご要望・誤りの報告" };

export default async function ProposeRequestPage({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  const sp = await searchParams;

  if (sp.done) {
    return (
      <>
        <SectionHeading title="ご要望・誤りの報告" en="VOICE" accent={2} />
        <ProposeTabs active="request" />
        <GamePanel tone="lav" className="pop-in mx-auto max-w-xl p-8 text-center sm:p-10">
          <p className="pixel text-2xl text-lav-deep">ACCEPTED!</p>
          <h1 className="mt-3 text-xl font-black">送信ありがとうございます</h1>
          <p className="mt-3 text-sm font-semibold text-ink-soft">
            ご意見・ご報告を受け付けました。管理者が内容を確認します。ご要望にお応えできるかは保証できませんが、すべて目を通します。
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <GameButton href="/" tone="secondary">
              HOME へ
            </GameButton>
            <GameButton href="/propose/request" tone="secondary">
              続けて送る
            </GameButton>
          </div>
        </GamePanel>
      </>
    );
  }

  return (
    <>
      <SectionHeading title="ご要望・誤りの報告" en="VOICE" accent={2} />
      <ProposeTabs active="request" />
      <p className="mb-6 text-sm font-semibold text-ink-soft">
        サイトへのご要望、登録内容の誤り、その他ご連絡したいことをお送りください。ログイン不要・匿名で送れます。
      </p>
      <GamePanel tone="lav" className="p-5 sm:p-7">
        <RequestForm />
      </GamePanel>
    </>
  );
}
