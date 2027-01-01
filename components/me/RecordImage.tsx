"use client";

import { useEffect, useRef, useState } from "react";
import { EVENT_TYPE_LABELS, type EventType, type MyRecordCounts } from "@/lib/types";
import { RECORD_TARGETS } from "@/lib/members";
import { formatDotDate, prefectureShort, weekdayEn } from "@/lib/format";
import { SITE } from "@/lib/site";

export interface RecordImageEvent {
  id: number;
  title: string;
  /** YYYY-MM-DD */
  date: string;
  venue: string;
  prefecture: string | null;
  type: EventType;
}

const SIZE = 1080;
/** One column per counter inside the card; right edges, counted from the left. */
const COLUMNS = [
  { field: "cheki", label: "チェキ", edge: 636 },
  { field: "photo", label: "写メ", edge: 796 },
  { field: "video", label: "動画", edge: 956 },
] as const;
type Field = (typeof COLUMNS)[number]["field"];
/** The only text that goes with a shared picture: the site's hashtag, nothing else. (X tags end at a hyphen, so
 *  underscores it is.) */
const SHARE_TEXT = "#ranaqura_live_archive";

const INK = "#2b2d5b";
const INK_SOFT = "#5b5e8c";
const INK_MUTED = "#8f92b8";
const SANS = '"M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", "Zen Maru Gothic", system-ui, sans-serif';
const PIXEL = '"DotGothic16", monospace';
const RAINBOW = ["#ff5b5b", "#ffa24d", "#ffd84d", "#7ddc8e", "#5fc9f5", "#a78bfa", "#ff8fc8"];
/** Same values as the colour tokens in app/globals.css, for the case the style sheet is not readable. */
const FALLBACK_DOT: Record<string, string> = {
  "bg-mc-red": "#ff5b5b",
  "bg-mc-yellow": "#ffd84d",
  "bg-mc-white": "#ffffff",
  "bg-mc-pink": "#ff8fc8",
  "bg-mc-sky": "#5fc9f5",
  "bg-mc-purple": "#a78bfa",
  "bg-mc-orange": "#ffa24d",
};

/** The site's theme colours, read from the CSS variables Tailwind puts on :root. (囲み's rainbow is drawn separately.) */
function dotColor(dotClass: string): string {
  const token = "--color-" + dotClass.replace(/^bg-/, "");
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return value || FALLBACK_DOT[dotClass] || INK_MUTED;
}

/** Fixed spots in the margins around the card, so the picture is the same every time it is made. */
const SPARKLES: [number, number, number][] = [
  [40, 56, 30],
  [540, 48, 24],
  [1040, 56, 30],
  [30, 540, 22],
  [1050, 540, 22],
  [40, 1046, 28],
  [1040, 1046, 34],
];

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Splits text into lines no wider than maxWidth; when there are more than maxLines, the last one ends with "…". */
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const lines: string[] = [];
  let rest = text.trim();
  while (rest && lines.length < maxLines) {
    if (ctx.measureText(rest).width <= maxWidth || lines.length === maxLines - 1) {
      if (ctx.measureText(rest).width <= maxWidth) {
        lines.push(rest);
      } else {
        let cut = rest.length;
        while (cut > 1 && ctx.measureText(rest.slice(0, cut) + "…").width > maxWidth) cut--;
        lines.push(rest.slice(0, cut) + "…");
      }
      break;
    }
    // Binary search for the longest prefix that fits.
    let lo = 1;
    let hi = rest.length;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (ctx.measureText(rest.slice(0, mid)).width <= maxWidth) lo = mid;
      else hi = mid - 1;
    }
    lines.push(rest.slice(0, lo));
    rest = rest.slice(lo).trim();
  }
  return lines;
}

/** Draws the commemorative card. Everything comes from arguments, so nothing is fetched. */
function drawRecordImage(canvas: HTMLCanvasElement, event: RecordImageEvent, rows: { key: string; dot: string; counts: MyRecordCounts }[]) {
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  const left = 124;
  const right = 956;
  const width = right - left;

  // Background: the site's pastel gradient with a few sparkles.
  const bg = ctx.createLinearGradient(0, 0, SIZE, SIZE);
  bg.addColorStop(0, "#c8f3e3");
  bg.addColorStop(0.35, "#cfeaff");
  bg.addColorStop(0.65, "#e7ddff");
  bg.addColorStop(1, "#ffd9ec");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
  ctx.textAlign = "center";
  for (const [x, y, size] of SPARKLES) {
    ctx.font = `400 ${size}px ${PIXEL}`;
    ctx.fillText("✦", x, y);
  }

  // Card.
  roundRect(ctx, 60, 60, 960, 960, 48);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(43, 45, 91, 0.14)";
  ctx.stroke();

  // Header.
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = INK_SOFT;
  ctx.font = `400 24px ${PIXEL}`;
  ctx.fillText(`✦ ${SITE.name}`, left, 152);
  ctx.fillStyle = INK;
  ctx.font = `400 60px ${PIXEL}`;
  ctx.fillText("MY RECORD", left, 226);
  ctx.fillStyle = INK_MUTED;
  ctx.font = `400 22px ${PIXEL}`;
  ctx.textAlign = "right";
  ctx.fillText("PRIVATE LOG", right, 226);
  ctx.save();
  ctx.setLineDash([10, 10]);
  ctx.strokeStyle = "rgba(43, 45, 91, 0.18)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left, 264);
  ctx.lineTo(right, 264);
  ctx.stroke();
  ctx.restore();

  // Event: date, type, title, venue.
  ctx.textAlign = "left";
  ctx.fillStyle = INK;
  ctx.font = `900 58px ${SANS}`;
  const date = formatDotDate(event.date);
  ctx.fillText(date, left, 334);
  const dateWidth = ctx.measureText(date).width;
  ctx.fillStyle = "#9179ee";
  ctx.font = `400 26px ${PIXEL}`;
  ctx.fillText(weekdayEn(event.date), left + dateWidth + 22, 332);
  const type = EVENT_TYPE_LABELS[event.type];
  ctx.font = `800 22px ${SANS}`;
  const chipWidth = ctx.measureText(type).width + 40;
  roundRect(ctx, right - chipWidth, 296, chipWidth, 42, 21);
  ctx.fillStyle = "#e7ddff";
  ctx.fill();
  ctx.fillStyle = "#9179ee";
  ctx.textAlign = "center";
  ctx.fillText(type, right - chipWidth / 2, 326);
  ctx.textAlign = "left";

  ctx.fillStyle = INK;
  ctx.font = `900 44px ${SANS}`;
  const titleLines = wrapText(ctx, event.title, width, 2);
  const titleTop = 396;
  titleLines.forEach((line, i) => ctx.fillText(line, left, titleTop + i * 54));
  const pref = prefectureShort(event.prefecture);
  const venueTop = titleTop + (titleLines.length - 1) * 54 + 62;
  ctx.fillStyle = INK_SOFT;
  ctx.font = `700 28px ${SANS}`;
  ctx.fillText(`@ ${event.venue}${pref ? `（${pref}）` : ""}`, left, venueTop);

  // Table: one row per target with a count. Rows share the space above the footer evenly (taller when few) and the
  // block sits in the middle of it, so a card with two rows does not look empty at the bottom.
  const tableTop = venueTop + 54;
  const footerTop = 900;
  const headerH = 42;
  const available = footerTop - tableTop - 16;
  const rowH = Math.min(110, Math.floor((available - headerH) / Math.max(rows.length, 1)));
  const tableY = tableTop + Math.floor((available - headerH - rowH * rows.length) / 2);
  const nameSize = rowH >= 96 ? 40 : rowH >= 64 ? 34 : rowH >= 44 ? 30 : 26;
  const valueSize = nameSize + 2;
  const labelSize = 20;
  ctx.fillStyle = INK_MUTED;
  ctx.font = `800 ${labelSize}px ${SANS}`;
  ctx.textAlign = "right";
  for (const col of COLUMNS) ctx.fillText(col.label, col.edge, tableY + labelSize);
  const rainbow = ctx.createLinearGradient(left + 8, 0, left + 44, 0);
  RAINBOW.forEach((c, i) => rainbow.addColorStop(i / (RAINBOW.length - 1), c));
  ctx.textBaseline = "middle";
  rows.forEach((row, i) => {
    const y = tableY + headerH + rowH * i + rowH / 2;
    ctx.beginPath();
    ctx.arc(left + 26, y, rowH >= 96 ? 18 : rowH >= 44 ? 15 : 12, 0, Math.PI * 2);
    ctx.fillStyle = row.dot === "rainbow-line" ? rainbow : dotColor(row.dot);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(43, 45, 91, 0.15)";
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = INK;
    ctx.font = `800 ${nameSize}px ${SANS}`;
    ctx.fillText(row.key, left + 58, y);
    ctx.textAlign = "right";
    for (const col of COLUMNS) {
      const n = row.counts[col.field as Field];
      ctx.fillStyle = n ? INK : "rgba(43, 45, 91, 0.22)";
      ctx.font = `900 ${valueSize}px ${SANS}`;
      ctx.fillText(String(n), col.edge, y);
    }
  });
  ctx.textBaseline = "alphabetic";

  // Footer: totals and the site address.
  ctx.save();
  ctx.setLineDash([10, 10]);
  ctx.strokeStyle = "rgba(43, 45, 91, 0.18)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left, footerTop);
  ctx.lineTo(right, footerTop);
  ctx.stroke();
  ctx.restore();
  ctx.textAlign = "left";
  ctx.fillStyle = INK_MUTED;
  ctx.font = `400 24px ${PIXEL}`;
  ctx.fillText("TOTAL", left, footerTop + 46);
  ctx.textAlign = "right";
  for (const col of COLUMNS) {
    const total = rows.reduce((sum, r) => sum + r.counts[col.field as Field], 0);
    ctx.fillStyle = INK;
    ctx.font = `900 ${total ? 34 : 28}px ${SANS}`;
    ctx.fillText(String(total), col.edge, footerTop + 48);
    const valueWidth = ctx.measureText(String(total)).width;
    ctx.fillStyle = INK_MUTED;
    ctx.font = `800 ${labelSize}px ${SANS}`;
    ctx.fillText(col.label, col.edge - valueWidth - 12, footerTop + 44);
  }
  ctx.textAlign = "center";
  ctx.fillStyle = INK_MUTED;
  ctx.font = `400 20px ${PIXEL}`;
  ctx.fillText(SITE.url.replace(/^https?:\/\//, ""), SIZE / 2, 986);
}

/** Loads the web fonts the card uses; a slow or blocked font must not keep the visitor waiting. */
async function waitForFonts(): Promise<void> {
  if (!document.fonts) return;
  const loads = [
    document.fonts.load(`900 44px "M PLUS Rounded 1c"`),
    document.fonts.load(`800 30px "M PLUS Rounded 1c"`),
    document.fonts.load(`700 22px "M PLUS Rounded 1c"`),
    document.fonts.load(`400 24px "DotGothic16"`),
  ];
  await Promise.race([Promise.all(loads), new Promise((resolve) => setTimeout(resolve, 2500))]);
}

/**
 * "Commemorative picture" of one event: the visitor's counts drawn into a JPEG. Everything happens in the browser
 * (Canvas 2D), so nothing is uploaded and no image service is involved. `compact` leaves out the explanation, for
 * places where the button sits in a list.
 */
export function RecordImage({
  event,
  counts,
  compact = false,
}: {
  event: RecordImageEvent;
  counts: Record<string, MyRecordCounts>;
  compact?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [image, setImage] = useState<{ url: string; file: File } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => () => {
    if (image) URL.revokeObjectURL(image.url);
  }, [image]);

  const rows = RECORD_TARGETS.map((t) => ({ key: t.key, dot: t.dot, counts: counts[t.key] ?? { cheki: 0, photo: 0, video: 0 } })).filter((r) =>
    r.counts.cheki || r.counts.photo || r.counts.video,
  );

  const make = async () => {
    const canvas = canvasRef.current;
    if (!canvas || rows.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      await waitForFonts();
      drawRecordImage(canvas, event, rows);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
      if (!blob) throw new Error("toBlob returned nothing");
      const file = new File([blob], `ranaqura-my-record-${event.date.replaceAll("-", "")}.jpg`, { type: "image/jpeg" });
      setImage((prev) => {
        if (prev) URL.revokeObjectURL(prev.url);
        return { url: URL.createObjectURL(blob), file };
      });
      setCanShare(Boolean(navigator.canShare?.({ files: [file] }) && navigator.share));
    } catch {
      setError("画像を作成できませんでした。もう一度お試しください。");
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    if (!image) return;
    try {
      // No title: some share targets add it to the post, and the post should hold the hashtag only.
      await navigator.share({ files: [image.file], text: SHARE_TEXT });
    } catch {
      // Cancelled by the visitor; nothing to report.
    }
  };

  return (
    <div className={`border-t-2 border-dashed border-candy pt-3 ${compact ? "mt-3" : "mt-6 pt-5"}`}>
      <div className={`flex flex-wrap items-center gap-3 ${compact ? "" : "justify-between"}`}>
        {!compact && (
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-black">記念画像</h3>
            <p className="mt-1 text-xs font-semibold text-ink-soft">
              このライブの記録を1枚のJPEGにまとめます。画像はこの端末内で作られ、何も送信されません。
            </p>
          </div>
        )}
        <button
          type="button"
          onClick={make}
          disabled={busy}
          className="btn-game bg-linear-to-r from-lav-deep to-mc-pink px-4 py-1.5 text-xs text-white [--btn-ring:var(--color-lav-deep)] disabled:opacity-60"
        >
          {busy ? "作成中…" : image ? "作り直す ▶" : "記念画像を作る ▶"}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-3 rounded-2xl border-2 border-candy-deep bg-candy px-4 py-3 text-sm font-bold">
          {error}
        </p>
      )}
      {image && (
        <div className="pop-in mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          <img
            src={image.url}
            width={SIZE}
            height={SIZE}
            alt={`${event.title}のMY RECORD記念画像`}
            className="w-full max-w-sm rounded-2xl border-2 border-white bg-white shadow-lg"
          />
          <div className="flex w-full flex-col gap-2 sm:w-auto">
            <a
              href={image.url}
              download={image.file.name}
              className="btn-game bg-linear-to-r from-candy-deep to-mc-orange px-5 py-2 text-center text-sm text-white [--btn-ring:var(--color-candy-deep)]"
            >
              JPEGで保存 ▶
            </a>
            {canShare && (
              <button
                type="button"
                onClick={share}
                className="btn-game bg-white px-5 py-2 text-sm text-ink [--btn-ring:var(--color-aqua-deep)] hover:bg-aqua"
              >
                共有する
              </button>
            )}
            <p className="text-xs font-semibold text-ink-muted">1080 × 1080 ・ 携帯では画像を長押しでも保存できます</p>
          </div>
        </div>
      )}
      <canvas ref={canvasRef} className="hidden" aria-hidden />
    </div>
  );
}
