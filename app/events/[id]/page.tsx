import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { appearanceSummaries, getEvent, getMyRecordForEvent, getSetlists, getUserById, listAppearancesForEvent } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { formatDotDate, isUpcoming, prefectureShort, stageTimeOf, weekdayEn } from "@/lib/format";
import { stageGroups } from "@/lib/types";
import { SITE } from "@/lib/site";
import { GamePanel } from "@/components/ui/GamePanel";
import { EventTypeChip } from "@/components/events/EventTypeChip";
import { StageTimeBadge } from "@/components/events/StageTimeBadge";
import { AppearanceBlock } from "@/components/events/AppearanceBlock";
import { MyRecordPanel } from "@/components/me/MyRecordPanel";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const event = /^\d+$/.test(id) ? await getEvent(Number(id)) : null;
  if (!event) return { title: "イベント" };
  // The description becomes the text of the SNS link card.
  const summary = (await appearanceSummaries([event.id])).get(event.id);
  const setlist = summary?.songs ? `セットリスト全${summary.songs}曲` : "セットリストは申請受付中";
  return {
    title: `${event.title}（${formatDotDate(event.event_date)}）`,
    description: `${formatDotDate(event.event_date)} ${weekdayEn(event.event_date)} @ ${event.venue_name} ／ ${setlist}。${SITE.description}`,
  };
}

export default async function EventDetailPage({ params }: PageProps) {
  const { id } = await params;
  const event = /^\d+$/.test(id) ? await getEvent(Number(id)) : null;
  if (!event) notFound();
  const appearances = await listAppearancesForEvent(event.id);
  const items = await getSetlists(appearances.map((a) => a.id));
  // MY RECORD costs two small indexed reads for logged-in visitors and none for everybody else.
  const session = await getUser();
  // A cookie can outlive its account (deleted on another device); then the visitor counts as signed out.
  const user = session ? await getUserById(session.uid) : null;
  const record = user ? await getMyRecordForEvent(user.id, event.id) : null;
  const multiple = appearances.length > 1;
  const stages = stageGroups(appearances);
  // Sets on the same stage are one stage; they are shown in their own boxes under the same number.
  const sameStageSets = Math.max(...stages.map((g) => g.length));
  const stageOf = (i: number) => appearances.slice(0, i + 1).filter((a) => !a.same_stage).length;
  const pref = prefectureShort(event.venue_prefecture);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    [event.venue_name, event.venue_prefecture, event.venue_city, event.venue_address].filter(Boolean).join(" "),
  )}`;

  return (
    <>
      <Link href="/events" className="pixel mb-4 inline-block text-xs text-ink-soft hover:text-lav-deep">
        ◀ QUEST LOG 一覧へ
      </Link>

      <GamePanel tone="lav" className="p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-3xl font-black tracking-wide sm:text-4xl">{formatDotDate(event.event_date)}</span>
          {multiple && appearances.at(-1)!.event_date !== event.event_date && (
            <span className="text-xl font-black text-ink-soft">〜 {formatDotDate(appearances.at(-1)!.event_date)}</span>
          )}
          <span className="pixel text-base text-lav-deep">{weekdayEn(event.event_date)}</span>
          <EventTypeChip type={event.event_type} />
          <span className={`pixel text-xs ${isUpcoming(event.event_date) ? "text-mint-deep" : "text-ink-muted"}`}>
            {isUpcoming(event.event_date) ? "UPCOMING" : "PAST"}
          </span>
          {stages.length > 1 && (
            <span className="pixel rounded-full border-2 border-lav bg-white/80 px-2.5 py-1 text-xs text-ink">{stages.length} STAGES</span>
          )}
          {sameStageSets > 1 && (
            <span className="pixel rounded-full border-2 border-lav bg-white/80 px-2.5 py-1 text-xs text-ink">同一ステージ {sameStageSets}ライブ</span>
          )}
        </div>
        <h1 className="mt-3 text-2xl font-black leading-tight sm:text-3xl">{event.title}</h1>

        <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
          <Info label="会場" en="MAP">
            <Link
              href={`/venues/${event.venue_id}`}
              className="font-extrabold text-lav-deep underline decoration-lav decoration-4 underline-offset-4"
            >
              {event.venue_name}
            </Link>
            {pref && <span className="ml-1 text-ink-muted">（{pref}）</span>}
            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="pixel ml-2 text-xs text-ink-soft hover:text-lav-deep"
            >
              MAP ▶
            </a>
          </Info>
          <Info label="持ち時間" en="PLAY TIME">
            {stages.length > 1 ? (
              <span className="text-xs font-semibold text-ink-soft">ステージごとに下へ表示（{stages.length}ステージ）</span>
            ) : sameStageSets > 1 ? (
              <span className="text-xs font-semibold text-ink-soft">同一ステージで{sameStageSets}ライブ（ライブごとに下へ表示）</span>
            ) : appearances[0] && (stageTimeOf(appearances[0]).label || stageTimeOf(appearances[0]).minutes) ? (
              <StageTimeBadge time={stageTimeOf(appearances[0])} />
            ) : (
              <span className="font-bold text-ink-muted">未登録</span>
            )}
          </Info>
          <Info label="チケット" en="TICKET">
            <span className="font-bold">{event.ticket_price ?? "—"}</span>
          </Info>
        </dl>

        {(event.official_url || event.note) && (
          <div className="mt-4 space-y-2 border-t-2 border-dashed border-lav pt-4 text-sm">
            {event.official_url && (
              <a
                href={event.official_url}
                target="_blank"
                rel="noreferrer noopener"
                className="btn-game bg-white px-4 py-1.5 text-xs [--btn-ring:var(--color-lav-deep)]"
              >
                公式ページ ▶
              </a>
            )}
            {event.note && <p className="whitespace-pre-wrap font-semibold text-ink-soft">{event.note}</p>}
          </div>
        )}
      </GamePanel>

      <section className="mt-10 space-y-5">
        <h2 className="flex items-center gap-3 text-xl font-black sm:text-2xl">
          <span className="pixel text-lg leading-none text-mc-purple" aria-hidden>
            ▶
          </span>
          セットリスト
          <span className="pixel mt-1 text-xs text-ink-soft">TRACKS</span>
        </h2>
        {appearances.map((a, i) => (
          <AppearanceBlock
            key={a.id}
            appearance={a}
            items={items.get(a.id) ?? []}
            multiple={multiple}
            stage={stageOf(i)}
            index={i}
            proposable={event.event_type !== "other"}
          />
        ))}
        {items.size > 0 && (
          <p className="text-xs font-semibold text-ink-muted">
            掲載内容に誤りがある場合は、各セットリストの下のボタンから正しい内容を申請してください。
          </p>
        )}
      </section>

      {/* Private log: how many cheki / photos the visitor took here. Only the visitor's own counts are ever read. */}
      <section className="mt-10">
        <h2 className="flex items-center gap-3 text-xl font-black sm:text-2xl">
          <span className="pixel text-lg leading-none text-mc-pink" aria-hidden>
            ▶
          </span>
          MY RECORD
          <span className="pixel mt-1 text-xs text-ink-soft">PRIVATE LOG</span>
        </h2>
        {user ? (
          <GamePanel tone="candy" className="mt-5 p-5 sm:p-7">
            <p className="mb-3 text-xs font-semibold text-ink-muted">
              このライブで撮ったチェキ・写メの枚数と動画の本数を記録します。記録はあなたにしか見えません。
            </p>
            <MyRecordPanel
              eventId={event.id}
              initial={record ?? {}}
              event={{ title: event.title, date: event.event_date, venue: event.venue_name, prefecture: event.venue_prefecture, type: event.event_type }}
            />
          </GamePanel>
        ) : (
          <GamePanel tone="candy" className="mt-5 p-6 text-center sm:p-8">
            <p className="text-sm font-semibold text-ink-soft">
              MY RECORD をはじめると、このライブで撮ったチェキ・写メの枚数と動画の本数をメンバー別に記録できます。記録はあなたにしか見えず、復元コードで別の端末にも引き継げます。
            </p>
            <div className="mt-5">
              <Link
                href="/me"
                className="btn-game bg-linear-to-r from-candy-deep to-mc-orange px-6 py-2.5 text-sm text-white [--btn-ring:var(--color-candy-deep)]"
              >
                MY RECORD をはじめる ▶
              </Link>
            </div>
          </GamePanel>
        )}
      </section>
    </>
  );
}

function Info({ label, en, children }: { label: string; en: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border-2 border-lav bg-white/70 px-4 py-3">
      <dt className="flex items-baseline gap-2">
        <span className="text-xs font-extrabold text-ink-soft">{label}</span>
        <span className="pixel text-[10px] text-ink-muted">{en}</span>
      </dt>
      <dd className="mt-1.5 flex flex-wrap items-center">{children}</dd>
    </div>
  );
}
