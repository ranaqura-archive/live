import type { Metadata } from "next";
import Link from "next/link";
import {
  getYearSummary,
  listAppearanceYears,
  songRanking,
  venueRanking,
  type SongRankingRow,
  type VenueRankingRow,
  type YearSummary,
} from "@/lib/db";
import { formatDotDate, pad2, prefectureShort, todayJST } from "@/lib/format";
import { SITE } from "@/lib/site";
import { GamePanel, type PanelTone } from "@/components/ui/GamePanel";
import { SectionHeading } from "@/components/ui/SectionHeading";

export const metadata: Metadata = {
  title: "ランキング",
  description: `年ごとの会場ランキングと楽曲の披露回数ランキング。${SITE.description}`,
};

interface SearchParams {
  year?: string;
}

/** Rows shown before the "もっと見る" toggle. */
const TOP = 10;

interface Ranked<T> {
  rank: number;
  row: T;
}

/** Rows come sorted by count; equal counts share a rank (1, 2, 2, 3). */
function withRank<T>(rows: T[], count: (row: T) => number): Ranked<T>[] {
  let rank = 0;
  return rows.map((row, i) => {
    if (i === 0 || count(row) !== count(rows[i - 1])) rank += 1;
    return { rank, row };
  });
}

const EMPTY_SUMMARY: YearSummary = { events: 0, stages: 0, songs: 0, performances: 0 };

export default async function RankingPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const years = await listAppearanceYears();
  const thisYear = Number(todayJST().slice(0, 4));
  const requested = sp.year && /^\d{4}$/.test(sp.year) ? Number(sp.year) : undefined;
  // Default to the current year while it has data, otherwise to the newest year.
  const year = requested && years.includes(requested) ? requested : years.includes(thisYear) ? thisYear : years[0];

  const [summary, venues, songs] = year
    ? await Promise.all([getYearSummary(year), venueRanking(year), songRanking(year)])
    : [EMPTY_SUMMARY, [], []];
  const venueRows = withRank(venues, (v) => v.stages);
  const songRows = withRank(songs, (s) => s.count);
  const venueMax = venues[0]?.stages ?? 0;
  const songMax = songs[0]?.count ?? 0;

  return (
    <>
      <SectionHeading title="ランキング" en="RANKING" accent={4} />

      {years.length > 0 && (
        <nav className="mb-5 flex flex-wrap gap-2" aria-label="年">
          {years.map((y) => (
            <Link
              key={y}
              href={y === thisYear ? "/ranking" : `/ranking?year=${y}`}
              aria-current={y === year ? "page" : undefined}
              className={`pixel rounded-full border-2 border-white px-4 py-1.5 text-sm transition ${
                y === year ? "bg-ink text-white" : "bg-white/80 text-ink-soft hover:bg-white"
              }`}
            >
              {y}
            </Link>
          ))}
        </nav>
      )}

      {summary.stages === 0 ? (
        <GamePanel className="p-8 text-center text-sm font-semibold text-ink-soft">
          {year ? `${year} 年のデータはまだありません` : "まだデータがありません"}
        </GamePanel>
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4" aria-label={`${year} 年のまとめ`}>
            <Stat label="EVENTS" value={summary.events} tone="aqua" />
            <Stat label="STAGES" value={summary.stages} tone="mint" />
            <Stat label="SONGS" value={summary.songs} tone="candy" />
            <Stat label="PLAY COUNT" value={summary.performances} tone="lav" />
          </section>

          <div className="mt-8 grid gap-10 lg:grid-cols-2">
            <section className="min-w-0">
              <SectionHeading title="会場ランキング" en="VENUE RANKING" accent={1} className="mb-3" />
              <GamePanel tone="mint">
                {venueRows.length > 0 ? (
                  <ol className="divide-y-2 divide-mint/60">
                    {venueRows.slice(0, TOP).map((r) => (
                      <VenueRow key={r.row.venue_id} ranked={r} max={venueMax} />
                    ))}
                    {venueRows.length > TOP && (
                      <li>
                        <More count={venueRows.length - TOP}>
                          {venueRows.slice(TOP).map((r) => (
                            <VenueRow key={r.row.venue_id} ranked={r} max={venueMax} />
                          ))}
                        </More>
                      </li>
                    )}
                  </ol>
                ) : (
                  <p className="p-6 text-center text-sm font-semibold text-ink-soft">この年の会場データはまだありません</p>
                )}
              </GamePanel>
            </section>

            <section className="min-w-0">
              <SectionHeading title="披露回数ランキング" en="SONG RANKING" accent={5} className="mb-3" />
              <GamePanel tone="candy">
                {songRows.length > 0 ? (
                  <ol className="divide-y-2 divide-candy/60">
                    {songRows.slice(0, TOP).map((r) => (
                      <SongRow key={r.row.title} ranked={r} max={songMax} />
                    ))}
                    {songRows.length > TOP && (
                      <li>
                        <More count={songRows.length - TOP}>
                          {songRows.slice(TOP).map((r) => (
                            <SongRow key={r.row.title} ranked={r} max={songMax} />
                          ))}
                        </More>
                      </li>
                    )}
                  </ol>
                ) : (
                  <p className="p-6 text-center text-sm font-semibold text-ink-soft">
                    この年のセットリストはまだ登録されていません
                  </p>
                )}
              </GamePanel>
            </section>
          </div>

          <p className="mt-6 text-xs font-semibold leading-relaxed text-ink-muted">
            {year} 年のうち、本日までに開催されたステージで集計しています。会場はステージごとに、楽曲は各ステージの曲（MC を除く）を 1 回として数えます。同数の場合は同じ順位になります。
          </p>
        </>
      )}
    </>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: PanelTone }) {
  return (
    <GamePanel tone={tone} className="px-3 py-3 text-center sm:py-4">
      <p className="pixel text-2xl text-ink sm:text-3xl">{value}</p>
      <p className="pixel mt-1 text-[10px] text-ink-soft sm:text-xs">{label}</p>
    </GamePanel>
  );
}

const BADGE = {
  1: "border-cream-deep bg-cream text-ink",
  2: "border-ink-muted bg-white text-ink",
  3: "border-candy-deep bg-candy text-ink",
} as const;

function RankBadge({ rank }: { rank: number }) {
  const tone = BADGE[rank as keyof typeof BADGE] ?? "border-aqua bg-white/80 text-ink-soft";
  return (
    <span className={`pixel shrink-0 rounded-full border-2 px-2 py-0.5 text-xs ${tone}`}>
      {rank === 1 && <span aria-hidden>★ </span>}
      {pad2(rank)}
    </span>
  );
}

/** Proportional bar; its minimum width keeps 1-count rows visible. */
function Bar({ value, max, colors }: { value: number; max: number; colors: string }) {
  const pct = max > 0 ? Math.max(4, Math.round((value / max) * 100)) : 0;
  return (
    <div className="h-2 overflow-hidden rounded-full bg-aqua/40" aria-hidden>
      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${colors})` }} />
    </div>
  );
}

const MINT_BAR = "var(--color-mint), var(--color-aqua)";
const CANDY_BAR = "var(--color-candy), var(--color-lav)";

function VenueRow({ ranked, max }: { ranked: Ranked<VenueRankingRow>; max: number }) {
  const v = ranked.row;
  const place = [prefectureShort(v.prefecture), v.city].filter(Boolean).join(" ");
  return (
    <li className="px-4 py-3">
      <div className="flex items-start gap-3">
        <RankBadge rank={ranked.rank} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <Link href={`/venues/${v.venue_id}`} className="truncate font-extrabold hover:text-lav-deep">
              {v.name}
            </Link>
            <span className="shrink-0">
              <span className="pixel text-base text-ink">{v.stages}</span>
              <span className="text-xs font-bold text-ink-soft"> 回</span>
            </span>
          </div>
          <p className="mt-0.5 text-[11px] font-semibold text-ink-muted">
            {[place, v.events !== v.stages ? `${v.events} EVENTS` : ""].filter(Boolean).join(" ・ ") || " "}
          </p>
          <div className="mt-1.5">
            <Bar value={v.stages} max={max} colors={MINT_BAR} />
          </div>
        </div>
      </div>
    </li>
  );
}

function SongRow({ ranked, max }: { ranked: Ranked<SongRankingRow>; max: number }) {
  const s = ranked.row;
  return (
    <li className="px-4 py-3">
      <div className="flex items-start gap-3">
        <RankBadge rank={ranked.rank} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <span className="truncate font-extrabold">{s.title}</span>
            <span className="shrink-0">
              <span className="pixel text-base text-ink">{s.count}</span>
              <span className="text-xs font-bold text-ink-soft"> 回</span>
            </span>
          </div>
          <p className="mt-0.5 text-[11px] font-semibold text-ink-muted">初披露 {formatDotDate(s.first_date)}</p>
          <div className="mt-1.5">
            <Bar value={s.count} max={max} colors={CANDY_BAR} />
          </div>
        </div>
      </div>
    </li>
  );
}

/** Native <details>: shows the remaining rows without client JavaScript. */
function More({ count, children }: { count: number; children: React.ReactNode }) {
  return (
    <details>
      <summary className="cursor-pointer list-none px-4 py-3 text-center text-sm font-extrabold text-ink-soft transition hover:text-lav-deep [&::-webkit-details-marker]:hidden">
        もっと見る（残り {count} 件）▼
      </summary>
      <ol className="divide-y-2 divide-white/60">{children}</ol>
    </details>
  );
}
