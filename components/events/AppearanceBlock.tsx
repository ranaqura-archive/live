import Link from "next/link";
import type { Appearance, SetlistItem } from "@/lib/types";
import { appearanceLabel, countSongs } from "@/lib/types";
import { formatDotDate, stageTimeOf, weekdayEn } from "@/lib/format";
import { GamePanel, type PanelTone } from "@/components/ui/GamePanel";
import { GameButton } from "@/components/ui/GameButton";
import { StageTimeBadge } from "./StageTimeBadge";
import { SetlistView } from "./SetlistView";

const TONES: PanelTone[] = ["aqua", "candy", "mint", "lav", "cream"];

interface AppearanceBlockProps {
  appearance: Appearance;
  items: SetlistItem[];
  /** True when the event has several boxes: shows the STAGE n / SAME STAGE header. */
  multiple: boolean;
  /** Number of the stage (1-based) this set was played on; sets on the same stage share it. */
  stage: number;
  index: number;
  /** False for events without setlists by nature (その他: オフ会, 特典会, …): no proposal CTA. */
  proposable?: boolean;
}

/** One set on the public event page: 持ち時間, SE, and its setlist (or a CTA to propose one). Sets on the same
 *  stage each get their own box, headed SAME STAGE instead of a stage number. */
export function AppearanceBlock({ appearance, items, multiple, stage, index, proposable = true }: AppearanceBlockProps) {
  const songs = countSongs(items);
  const label = appearanceLabel(appearance, multiple);
  const stageTime = stageTimeOf(appearance);

  return (
    <GamePanel tone={multiple ? TONES[index % TONES.length] : "aqua"} className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {multiple && (
          <h3 className="text-lg font-black">
            <span className="pixel mr-2 text-sm text-lav-deep">{appearance.same_stage ? "SAME STAGE" : `STAGE ${stage}`}</span>
            {label}
          </h3>
        )}
        {multiple && (
          <span className="text-sm font-bold text-ink-soft">
            {formatDotDate(appearance.event_date)}{" "}
            <span className="pixel text-xs text-ink-muted">{weekdayEn(appearance.event_date)}</span>
          </span>
        )}
        {appearance.stage_venue_name && appearance.venue_id && (
          <Link
            href={`/venues/${appearance.venue_id}`}
            className="text-sm font-bold text-ink-soft underline decoration-lav decoration-4 underline-offset-4 hover:text-lav-deep"
          >
            <span aria-hidden>📍</span> {appearance.stage_venue_name}
          </Link>
        )}
        <StageTimeBadge time={stageTime} />
        {appearance.uses_se !== null && (
          <span
            className={`pixel rounded-full border-2 px-2.5 py-1 text-xs ${
              appearance.uses_se ? "border-mc-yellow bg-cream text-ink" : "border-aqua bg-white/80 text-ink-muted"
            }`}
          >
            SE {appearance.uses_se ? "あり" : "なし"}
          </span>
        )}
        {songs > 0 && <span className="pixel ml-auto text-xs text-ink-soft">全{songs}曲</span>}
      </div>
      {appearance.note && <p className="mt-2 text-xs font-semibold text-ink-soft">{appearance.note}</p>}

      <div className="mt-4">
        {items.length > 0 ? (
          <>
            <SetlistView items={items} />
            <div className="mt-4">
              <GameButton href={`/propose?appearance=${appearance.id}`} tone="secondary" size="sm">
                このセットリストの修正を申請する
              </GameButton>
            </div>
          </>
        ) : proposable ? (
          <div className="rounded-2xl border-2 border-dashed border-aqua bg-white/60 p-5 text-center">
            <p className="pixel text-xs text-ink-muted">NO DATA</p>
            <p className="mt-1.5 text-sm font-semibold text-ink-soft">
              この{multiple && !appearance.same_stage ? "ステージ" : "ライブ"}のセットリストはまだ登録されていません。
              <br />
              現地に行った方は、覚えている曲順を申請してください！
            </p>
            <div className="mt-4">
              <GameButton href={`/propose?appearance=${appearance.id}`} tone="accent" size="sm">
                セットリストを申請する
              </GameButton>
            </div>
          </div>
        ) : (
          <p className="pixel rounded-2xl border-2 border-dashed border-aqua bg-white/60 p-4 text-center text-xs text-ink-muted">
            セットリストの登録対象外のイベントです
          </p>
        )}
      </div>
    </GamePanel>
  );
}
