import type { Metadata } from "next";
import Link from "next/link";
import { getUser } from "@/lib/auth";
import { getUserById, listMyRecords } from "@/lib/db";
import { formatDotDate, prefectureShort, weekdayEn } from "@/lib/format";
import { RECORD_TARGETS } from "@/lib/members";
import type { MyRecordCounts, MyRecordEntry } from "@/lib/types";
import { GamePanel, type PanelTone } from "@/components/ui/GamePanel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { EventTypeChip } from "@/components/events/EventTypeChip";
import { DeleteAccountForm } from "@/components/me/DeleteAccountForm";

export const metadata: Metadata = { title: "MY RECORD", robots: { index: false } };

const ERRORS: Record<string, string> = {
  not_configured: "X ログインは現在利用できません。",
  state: "セッションの有効期限が切れました。もう一度ログインしてください。",
  denied: "X での認可がキャンセルされました。",
  token: "X との通信に失敗しました。少ししてから再度お試しください。",
  user: "X アカウント情報を取得できませんでした。",
  db: "アカウントの作成に失敗しました。少ししてから再度お試しください。",
};

export default async function MePage({ searchParams }: { searchParams: Promise<{ error?: string; x?: string }> }) {
  const sp = await searchParams;
  const error = sp.error ? (ERRORS[sp.error] ?? "ログインに失敗しました。") : null;
  // What X answered when the login failed on X's side (set by the callback; no secrets in it).
  const detail = error && sp.x ? sp.x.slice(0, 200) : null;
  const session = await getUser();
  // A cookie can outlive its account; then it simply counts as logged out.
  const user = session ? await getUserById(session.uid) : null;

  if (!user) {
    return (
      <div className="mx-auto max-w-lg">
        <SectionHeading title="MY RECORD" en="PRIVATE LOG" accent={4} />
        <GamePanel tone="candy" className="p-6 text-center sm:p-8">
          <p className="pixel text-sm text-candy-deep">ログインが必要です</p>
          <h1 className="mt-2 text-xl font-black">X アカウントでログイン</h1>
          <p className="mt-3 text-sm font-semibold text-ink-soft">
            ログインすると、ライブごとに撮ったチェキ・写メの枚数をメンバー別に記録できます。記録はあなたにしか見えず、どこにも公開されません。
          </p>
          {error && (
            <p role="alert" className="mt-4 rounded-2xl border-2 border-candy-deep bg-candy px-4 py-3 text-sm font-bold">
              {error}
              {detail && <span className="mt-1 block text-xs font-semibold text-ink-soft">X の応答: {detail}</span>}
            </p>
          )}
          <div className="mt-6">
            <a href="/api/auth/x/login?next=%2Fme" className="btn-game bg-ink px-7 py-3 text-base text-white [--btn-ring:var(--color-ink)]">
              X でログイン ▶
            </a>
          </div>
          <p className="mt-6 text-xs font-semibold text-ink-muted">
            ログインすると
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

  return (
    <>
      <SectionHeading title="MY RECORD" en="PRIVATE LOG" accent={4} />
      <GamePanel tone="aqua" className="flex flex-wrap items-center gap-4 p-5">
        {user.x_image_url && (
          // Served by X; a plain <img> because the Worker does not optimise remote images.
          <img src={user.x_image_url} alt="" width={56} height={56} referrerPolicy="no-referrer" className="h-14 w-14 rounded-full border-2 border-white" />
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-black">{user.x_name}</h1>
          <p className="truncate text-sm font-semibold text-ink-soft">@{user.x_username}</p>
        </div>
        <a href="/api/auth/x/logout" className="pixel text-xs text-ink-soft hover:text-lav-deep">
          LOGOUT ▶
        </a>
      </GamePanel>

      <section className="mt-6 grid grid-cols-3 gap-3 sm:gap-4" aria-label="合計">
        <Stat label="EVENTS" value={summary.events.length} tone="lav" />
        <Stat label="CHEKI" value={summary.cheki} tone="candy" />
        <Stat label="PHOTO" value={summary.photo} tone="mint" />
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-black">メンバー別の内訳</h2>
        <GamePanel tone="candy" className="divide-y-2 divide-candy/60">
          {RECORD_TARGETS.map((target) => {
            const t = summary.byTarget[target.key] ?? { cheki: 0, photo: 0 };
            return (
              <div key={target.key} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <span aria-hidden className={`h-3.5 w-3.5 shrink-0 rounded-full border-2 border-ink/15 ${target.dot}`} />
                <span className="flex-1 font-extrabold">{target.key}</span>
                <span className="w-24 text-right text-xs font-semibold text-ink-soft">
                  チェキ <b className="text-ink">{t.cheki}</b>
                </span>
                <span className="w-24 text-right text-xs font-semibold text-ink-soft">
                  写メ <b className="text-ink">{t.photo}</b>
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
                          {row.target_key} チェキ{row.cheki}・写メ{row.photo}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </GamePanel>
            </div>
          ))
        )}
      </section>

      <section className="mt-10">
        <GamePanel tone="candy" className="p-5 sm:p-6">
          <h2 className="text-sm font-black">アカウントを削除</h2>
          <p className="mt-1 text-xs font-semibold text-ink-soft">
            X アカウントとの連携を解き、記録した枚数をすべて消します。この操作は取り消せません。
          </p>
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
  for (const r of records) {
    const t = (byTarget[r.target_key] ??= { cheki: 0, photo: 0 });
    t.cheki += r.cheki;
    t.photo += r.photo;
    cheki += r.cheki;
    photo += r.photo;
    const group = groups.get(r.event_id);
    if (group) group.rows.push(r);
    else groups.set(r.event_id, { rows: [r] });
  }
  // Records arrive newest event first, so the map keeps that order.
  return { byTarget, events: [...groups.values()], cheki, photo };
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
