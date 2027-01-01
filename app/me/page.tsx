import type { Metadata } from "next";
import Link from "next/link";
import { getUser } from "@/lib/auth";
import { getUserById, listMyRecords } from "@/lib/db";
import { dateOfJST, formatDotDate, prefectureShort, weekdayEn } from "@/lib/format";
import { RECORD_TARGETS } from "@/lib/members";
import type { MyRecordCounts, MyRecordEntry } from "@/lib/types";
import { GamePanel, type PanelTone } from "@/components/ui/GamePanel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { EventTypeChip } from "@/components/events/EventTypeChip";
import { DeleteAccountForm } from "@/components/me/DeleteAccountForm";
import { NameForm } from "@/components/me/NameForm";
import { RecoveryCodePanel } from "@/components/me/RecoveryCodePanel";
import { RecordImage } from "@/components/me/RecordImage";
import { StartPanel } from "@/components/me/StartPanel";

export const metadata: Metadata = { title: "MY RECORD", robots: { index: false } };

export default async function MePage() {
  const session = await getUser();
  // A cookie can outlive its account; then it simply counts as signed out.
  const user = session ? await getUserById(session.uid) : null;

  if (!user) {
    return (
      <div className="mx-auto max-w-xl">
        <SectionHeading title="MY RECORD" en="PRIVATE LOG" accent={4} />
        <GamePanel tone="candy" className="p-6 text-center sm:p-8">
          <h1 className="text-xl font-black">チェキ・写メ・動画の自分だけの記録</h1>
          <p className="mt-3 text-sm font-semibold text-ink-soft">
            ライブごとに撮ったチェキ・写メの枚数と動画の本数をメンバー別に記録できます。記録はあなたにしか見えず、どこにも公開されません。
            ログインもメールアドレスも不要で、発行される復元コードで別の端末に引き継げます。
          </p>
          <p className="mt-4 text-xs font-semibold text-ink-muted">
            始めると
            <Link href="/terms" className="mx-1 font-bold text-ink underline decoration-candy-deep decoration-2 underline-offset-2">
              利用規約
            </Link>
            と
            <Link href="/privacy" className="mx-1 font-bold text-ink underline decoration-candy-deep decoration-2 underline-offset-2">
              プライバシーポリシー
            </Link>
            に同意したものとみなされます。
          </p>
        </GamePanel>
        <div className="mt-5">
          <StartPanel />
        </div>
      </div>
    );
  }

  const summary = summarize(await listMyRecords(user.id));
  const rowsOf = (event: EventGroup) => [...event.rows].sort((a, b) => targetIndex(a.target_key) - targetIndex(b.target_key));
  const years = new Map<string, EventGroup[]>();
  for (const event of summary.events) {
    const year = event.rows[0].event_date.slice(0, 4);
    years.set(year, [...(years.get(year) ?? []), event]);
  }
  const name = session?.name ?? user.name;

  return (
    <>
      <SectionHeading title="MY RECORD" en="PRIVATE LOG" accent={4} />
      <GamePanel tone="aqua" className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-black">{name || "名前未設定"}</h1>
            <p className="text-xs font-semibold text-ink-soft">{formatDotDate(dateOfJST(user.created_at))} にはじめました</p>
          </div>
          <a href="/api/auth/me/logout" className="pixel text-xs text-ink-soft hover:text-lav-deep">
            LOGOUT ▶
          </a>
        </div>
        <NameForm initial={user.name} />
      </GamePanel>

      <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4" aria-label="合計">
        <Stat label="EVENTS" value={summary.events.length} tone="lav" />
        <Stat label="CHEKI" value={summary.cheki} tone="candy" />
        <Stat label="PHOTO" value={summary.photo} tone="mint" />
        <Stat label="VIDEO" value={summary.video} tone="aqua" />
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-black">メンバー別の内訳</h2>
        <GamePanel tone="candy" className="divide-y-2 divide-candy/60">
          {RECORD_TARGETS.map((target) => {
            const t = summary.byTarget[target.key] ?? { cheki: 0, photo: 0, video: 0 };
            return (
              <div key={target.key} className="flex items-center gap-2 px-3 py-2.5 text-sm sm:gap-3 sm:px-4">
                <span aria-hidden className={`h-3.5 w-3.5 shrink-0 rounded-full border-2 border-ink/15 ${target.dot}`} />
                <span className="min-w-0 flex-1 truncate font-extrabold">{target.key}</span>
                <span className="w-[4.25rem] text-right text-xs font-semibold text-ink-soft">
                  チェキ <b className="text-ink">{t.cheki}</b>
                </span>
                <span className="w-[3.75rem] text-right text-xs font-semibold text-ink-soft">
                  写メ <b className="text-ink">{t.photo}</b>
                </span>
                <span className="w-[3.75rem] text-right text-xs font-semibold text-ink-soft">
                  動画 <b className="text-ink">{t.video}</b>
                </span>
              </div>
            );
          })}
        </GamePanel>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-black">記録したライブ</h2>
        {summary.events.length === 0 ? (
          <GamePanel className="mt-3 p-6 text-center text-sm font-semibold text-ink-soft">
            まだ記録がありません。イベントページの「MY RECORD」から記録できます ✦
            <div className="mt-4">
              <Link href="/events" className="btn-game bg-white px-5 py-2 text-sm text-ink [--btn-ring:var(--color-aqua-deep)]">
                QUEST LOG へ
              </Link>
            </div>
          </GamePanel>
        ) : (
          [...years].map(([year, events]) => (
            <div key={year}>
              <h3 className="pixel mt-5 text-sm text-lav-deep">{year}</h3>
              <GamePanel tone="aqua" className="mt-2 divide-y-2 divide-aqua/60">
                {events.map((event) => (
                  <div key={event.rows[0].event_id} className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-black">{formatDotDate(event.rows[0].event_date)}</span>
                      <span className="pixel text-ink-muted">{weekdayEn(event.rows[0].event_date)}</span>
                      <EventTypeChip type={event.rows[0].event_type} />
                      <span className="text-ink-muted">
                        @ {event.rows[0].venue_name}
                        {event.rows[0].venue_prefecture && <span className="ml-1">({prefectureShort(event.rows[0].venue_prefecture)})</span>}
                      </span>
                    </div>
                    <Link href={`/events/${event.rows[0].event_id}`} className="mt-0.5 block text-sm font-extrabold hover:text-lav-deep">
                      {event.rows[0].event_title}
                    </Link>
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {rowsOf(event).map((row) => (
                        <li
                          key={row.target_key}
                          className="flex items-center gap-1.5 rounded-full border-2 border-white bg-white/80 px-2.5 py-0.5 text-xs font-bold"
                        >
                          <span aria-hidden className={`h-2.5 w-2.5 rounded-full border border-ink/15 ${dotOf(row.target_key)}`} />
                          {row.target_key} {partsOf(row)}
                        </li>
                      ))}
                    </ul>
                    {/* The commemorative picture is drawn on the visitor's own device from these saved rows. */}
                    <RecordImage
                      compact
                      event={{
                        id: event.rows[0].event_id,
                        title: event.rows[0].event_title,
                        date: event.rows[0].event_date,
                        venue: event.rows[0].venue_name,
                        prefecture: event.rows[0].venue_prefecture,
                        type: event.rows[0].event_type,
                      }}
                      counts={Object.fromEntries(event.rows.map((r) => [r.target_key, { cheki: r.cheki, photo: r.photo, video: r.video }]))}
                    />
                  </div>
                ))}
              </GamePanel>
            </div>
          ))
        )}
      </section>

      <section className="mt-10 grid gap-5 md:grid-cols-2">
        <RecoveryCodePanel />
        <GamePanel tone="candy" className="p-5 sm:p-6">
          <h2 className="text-sm font-black">アカウントを削除</h2>
          <p className="mt-1 text-xs font-semibold text-ink-soft">記録した内容をすべて消し、このアカウントは二度と開けなくなります。この操作は取り消せません。</p>
          <div className="mt-4">
            <DeleteAccountForm />
          </div>
        </GamePanel>
      </section>

      <p className="mt-6 text-xs font-semibold text-ink-muted">
        記録はあなたにしか見えません。
        <Link href="/privacy" className="ml-1 underline decoration-candy-deep decoration-2 underline-offset-2 hover:text-lav-deep">
          プライバシーポリシー
        </Link>
      </p>
    </>
  );
}

interface EventGroup {
  rows: MyRecordEntry[];
}

/** Totals come from the one record list, so /me needs a single query. */
function summarize(records: MyRecordEntry[]) {
  const byTarget: Record<string, MyRecordCounts> = {};
  const groups = new Map<number, EventGroup>();
  let cheki = 0;
  let photo = 0;
  let video = 0;
  for (const r of records) {
    const t = (byTarget[r.target_key] ??= { cheki: 0, photo: 0, video: 0 });
    t.cheki += r.cheki;
    t.photo += r.photo;
    t.video += r.video;
    cheki += r.cheki;
    photo += r.photo;
    video += r.video;
    const group = groups.get(r.event_id);
    if (group) group.rows.push(r);
    else groups.set(r.event_id, { rows: [r] });
  }
  // Records arrive newest event first, so the map keeps that order.
  return { byTarget, events: [...groups.values()], cheki, photo, video };
}

/** "チェキ2・写メ1" for a recorded target; counters at 0 are left out. */
function partsOf(row: MyRecordEntry) {
  return [
    row.cheki && `チェキ${row.cheki}`,
    row.photo && `写メ${row.photo}`,
    row.video && `動画${row.video}`,
  ]
    .filter(Boolean)
    .join("・");
}

const targetIndex = (key: string) => {
  const i = RECORD_TARGETS.findIndex((t) => t.key === key);
  return i === -1 ? RECORD_TARGETS.length : i;
};
const dotOf = (key: string) => RECORD_TARGETS.find((t) => t.key === key)?.dot ?? "bg-ink-muted";

function Stat({ label, value, tone }: { label: string; value: number; tone: PanelTone }) {
  return (
    <GamePanel tone={tone} className="px-2 py-3 text-center sm:py-4">
      <p className="pixel text-2xl text-ink sm:text-3xl">{value}</p>
      <p className="pixel mt-1 text-[10px] text-ink-soft sm:text-xs">{label}</p>
    </GamePanel>
  );
}
