// Imports past setlists (+ venues) from the fan-maintained Google Spreadsheet and generates a SQL file.
//
//   node scripts/import-sheet.mjs <xlsx | csv | google-sheets-url> [--year 2026] [--out db/import/2026-setlists.sql]
//                                   [--venues <xlsx | csv | url>] [--sheet NAME] [--venues-sheet NAME]
//                                   [--appearances-from ID]   # only stages with that id or later (for an already imported database)
//   npm run db:import              # apply the generated file to the local D1 (tracked in d1_imports)
//   npm run db:import -- --remote  # apply to production
//
// Setlist sheet (header row containing "No." in the 2nd column):
//   No. | 日付 | ライブ | 持ち時間 (minutes | 単独 | "") | 曲数 | SE (〇/×) | 1 … 25 (song order)
// Song cells: "MC" = MC row, "EN" = encore starts, "x" = end, "曲名(メモ)" = note.
// A row without No. / 日付 / ライブ that continues a setlist is a second stage of the previous row.
// Events listed in SAME_STAGE_SETS instead played several sets on one stage there: every row stays its own
// appearance (labelled 1本目 / 2本目), the following ones flagged same_stage = 1.
// Stages of the same event on the same date (rows with the same name and date) become one event with several
// appearances. An event that continues on later days is registered as one event per day.
//
// Venue sheet (optional, same workbook unless --venues is given; header rows containing 日付 / ライブ / 会場):
//   日付 | ライブ | 会場 | …   — per-date venue names. Records of the setlist sheet are matched by
// date + name; entries that only exist there (オフ会, 特典会, …) become events of kind その他.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readXlsx } from "./xlsx.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [source, ...flags] = process.argv.slice(2);
if (!source) {
  console.error(
    "usage: node scripts/import-sheet.mjs <xlsx | csv | google-sheets-url> [--year YYYY] [--out file.sql] [--venues <xlsx | csv | url>] [--sheet NAME] [--venues-sheet NAME]",
  );
  process.exit(1);
}
const flag = (name, fallback) => {
  const i = flags.indexOf(name);
  return i >= 0 ? flags[i + 1] : fallback;
};
const year = Number(flag("--year", String(new Date().getFullYear())));
const outPath = resolve(root, flag("--out", `db/import/${year}-setlists.sql`));
const GROUP_DAYS = 3; // same event name within this many days = one event, several stages

/* ---------- load ---------- */

/** RFC 4180 parser (double quotes, embedded newlines). */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

const isZip = (buf) => buf.subarray(0, 2).toString("latin1") === "PK";
const asSheets = (buf, name) => (isZip(buf) ? readXlsx(buf) : [{ name, rows: parseCsv(buf.toString("utf8").replace(/^\uFEFF/, "")) }]);

/** Google Sheets URLs are fetched as a whole workbook (xlsx): single-sheet CSV exports need a login for link-shared files. */
async function loadSheets(src) {
  if (!/^https?:\/\//.test(src)) return asSheets(readFileSync(resolve(src)), basename(src));
  const id = src.match(/\/d\/([^/]+)/)?.[1];
  if (!id && !src.includes("/export?")) throw new Error(`cannot find the spreadsheet id in ${src}`);
  const url = src.includes("/export?") ? src : `https://docs.google.com/spreadsheets/d/${id}/export?format=xlsx`;
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) throw new Error(`download failed: HTTP ${res.status} (${url})`);
  return asSheets(Buffer.from(await res.arrayBuffer()), "sheet1");
}

const pad2 = (n) => String(n).padStart(2, "0");
/** "1/3" (with --year), "2026-01-03", "2026/1/3" or an Excel serial number (xlsx date cells). */
function parseDate(cell, fallbackYear) {
  const s = cell.trim();
  if (/^\d+$/.test(s) && Number(s) >= 30000) {
    return new Date(Date.UTC(1899, 11, 30) + Number(s) * 86400000).toISOString().slice(0, 10);
  }
  let m = /^(\d{1,2})\/(\d{1,2})$/.exec(s);
  if (m) return `${fallbackYear}-${pad2(m[1])}-${pad2(m[2])}`;
  m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s);
  return m ? `${m[1]}-${pad2(m[2])}-${pad2(m[3])}` : null;
}

const warnings = [];

/* ---------- parse the setlist sheet ---------- */

const sheets = await loadSheets(source);
const isSetlistSheet = (s) => s.rows.some((r) => r[1]?.trim() === "No.");
const pickSheet = (list, wanted, accept, what) => {
  if (wanted) {
    const s = list.find((x) => x.name === wanted);
    if (!s) throw new Error(`${what} sheet "${wanted}" was not found; available: ${list.map((x) => x.name).join(", ")}`);
    return s;
  }
  const s = list.find(accept);
  if (!s) throw new Error(`${what} sheet was not found in: ${list.map((x) => x.name).join(", ")}`);
  return s;
};
const setlistSheet = pickSheet(sheets, flag("--sheet"), isSetlistSheet, "setlist");

const rows = setlistSheet.rows;
const headerIndex = rows.findIndex((r) => r[1]?.trim() === "No.");
const header = rows[headerIndex];
const col = (name) => header.findIndex((h) => h.trim() === name);
const C = { no: 1, date: col("日付"), name: col("ライブ"), time: col("持ち時間"), count: col("曲数"), se: col("SE") };
const songCols = header.map((h, i) => (/^\d+$/.test(h.trim()) ? i : -1)).filter((i) => i >= 0);
if (C.date < 0 || C.name < 0 || songCols.length === 0) {
  throw new Error(`unexpected header: ${header.slice(0, 35).join(" | ")}`);
}

const records = [];

/** 持ち時間 / SE / song cells of one sheet row. */
function parseStage(row, label) {
  const time = (row[C.time] ?? "").trim();
  const declared = Number((row[C.count] ?? "").trim());
  const se = (row[C.se] ?? "").trim();

  let section = "main";
  let encores = 0;
  const items = [];
  for (const i of songCols) {
    const cell = (row[i] ?? "").trim();
    if (!cell) continue;
    if (/^(x|×)$/i.test(cell)) break;
    if (/^MC$/i.test(cell)) {
      items.push({ title: "", section: "mc", note: null });
      continue;
    }
    if (/^E\.?N\.?$/i.test(cell)) {
      encores += 1;
      section = encores >= 2 ? "double_encore" : "encore";
      continue;
    }
    const annotated = cell.match(/^(.+?)\s*[（(]([^（）()]+)[）)]\s*$/);
    if (annotated) items.push({ title: annotated[1].trim(), section, note: annotated[2].trim() });
    else items.push({ title: cell, section, note: null });
  }
  const songs = items.filter((it) => it.section !== "mc").length;
  if (Number.isFinite(declared) && declared > 0 && songs !== declared) {
    warnings.push(`${label}: 曲数=${declared} but ${songs} songs parsed`);
  }
  return { time, se, items, songs };
}

for (const row of rows.slice(headerIndex + 1)) {
  const no = Number((row[C.no] ?? "").trim());
  const hasSongs = songCols.some((i) => (row[i] ?? "").trim());
  if (!Number.isInteger(no) || no <= 0) {
    // A row without No. / 日付 / ライブ that continues the setlist is a second stage of the
    // previous record, on the same date.
    const previous = records.at(-1);
    if (!previous || !hasSongs) continue;
    records.push({
      ...parseStage(row, `continuation of ${previous.date} ${previous.name}`),
      no: null,
      date: previous.date,
      name: previous.name,
      venue: null,
      match: null,
      continuation: true,
    });
    continue;
  }
  const rawDate = (row[C.date] ?? "").trim();
  const date = parseDate(rawDate, year);
  const name = (row[C.name] ?? "").trim().replace(/\s+/g, " ");

  if (!rawDate && !name) {
    if (hasSongs) warnings.push(`No.${no}: setlist present but 日付/ライブ are empty — skipped`);
    continue;
  }
  if (!date) {
    warnings.push(`No.${no}: unreadable 日付 "${rawDate}" — skipped`);
    continue;
  }
  records.push({ ...parseStage(row, `No.${no} ${date} ${name}`), no, date, name, venue: null, match: null, continuation: false });
}

/* ---------- parse the venue sheet and attach venues ---------- */

function parseVenueSheet(sheet) {
  const entries = [];
  let columns = null;
  for (const row of sheet.rows) {
    const dateCol = row.findIndex((c) => c.trim() === "日付");
    const nameCol = dateCol < 0 ? -1 : row.findIndex((c, i) => i > dateCol && c.trim() === "ライブ");
    const venueCol = nameCol < 0 ? -1 : row.findIndex((c, i) => i > nameCol && c.trim() === "会場");
    if (venueCol >= 0) {
      columns = { date: dateCol, name: nameCol, venue: venueCol };
      continue;
    }
    if (!columns) continue;
    const date = parseDate(row[columns.date] ?? "", year);
    const name = (row[columns.name] ?? "").trim().replace(/\s+/g, " ");
    const venue = (row[columns.venue] ?? "").trim();
    if (date && name && venue) entries.push({ date, name, venue });
  }
  return entries;
}

/** Case / width / punctuation insensitive comparison key for event names. */
const norm = (s) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[!！?？'’`´]/g, "")
    .replace(/[（(\[【「『{]/g, "(")
    .replace(/[）)\]】」』}]/g, ")");

let venueEntries = [];
const venueOnly = [];
if (flag("--venues") ?? sheets.some((s) => s !== setlistSheet && parseVenueSheet(s).length > 0)) {
  const venueSheets = flag("--venues") ? await loadSheets(flag("--venues")) : sheets;
  const venueSheet = pickSheet(
    venueSheets,
    flag("--venues-sheet"),
    (s) => parseVenueSheet(s).length > 0,
    "venue",
  );
  venueEntries = parseVenueSheet(venueSheet);
  console.log(`venue sheet: "${venueSheet.name}" — ${venueEntries.length} entries`);

  const used = new Set();
  for (const rec of records) {
    const key = norm(rec.name);
    const sameDay = venueEntries.filter((e) => e.date === rec.date);
    let hit = sameDay.find((e) => norm(e.name) === key);
    let kind = "exact";
    if (!hit) {
      const fuzzy = sameDay.filter((e) => {
        const k = norm(e.name);
        return k.length >= 4 && (k.includes(key) || key.includes(k));
      });
      const venues = [...new Set(fuzzy.map((e) => e.venue))];
      if (venues.length === 1) {
        hit = fuzzy[0];
        kind = "similar name";
      } else {
        const byName = venueEntries.filter((e) => norm(e.name) === key);
        const named = [...new Set(byName.map((e) => e.venue))];
        if (named.length === 1) {
          hit = byName[0];
          kind = "name only";
        }
      }
    }
    if (hit) {
      rec.venue = hit.venue;
      rec.match = kind;
      used.add(hit);
      if (kind !== "exact") warnings.push(`No.${rec.no} ${rec.date} ${rec.name}: matched "${hit.name}" by ${kind} → ${hit.venue}`);
    }
  }
  for (const e of venueEntries) {
    // Entries without a setlist-sheet row (オフ会, 特典会, …) become events of kind その他 below.
    if (!used.has(e) && !venueOnly.some((x) => x.date === e.date && x.name === e.name && x.venue === e.venue)) venueOnly.push(e);
  }
} else {
  console.log("venue sheet: none — falling back to venue names found in event titles");
}

/* ---------- group into events → appearances ---------- */

// Stages of the same event on the same date form one event with several stages (the sheet records a
// second stage of a day as a row without No.); an event that continues on later days becomes one event per day.
const groups = [];
for (const rec of records) {
  const last = groups.at(-1);
  if (last && last.name === rec.name && last.date === rec.date) last.records.push(rec);
  else groups.push({ name: rec.name, date: rec.date, records: [rec] });
}
// A group that continues the previous group's event (same name within GROUP_DAYS).
groups.forEach((g, i) => {
  const prev = groups[i - 1];
  g.continues = i > 0 && prev.name === g.name && (Date.parse(g.date) - Date.parse(prev.date)) / 86400000 <= GROUP_DAYS;
});
// First days keep the sequential ids they always had (links to them stay valid); later days follow after them.
const ordered = [...groups.filter((g) => !g.continues), ...groups.filter((g) => g.continues)];

/* ---------- classify ---------- */

/** Venues that can be told from the event title when the venue sheet has no entry. */
const VENUE_RULES = [/Spotify O-EAST/i, /KANDA SQUARE HALL/i, /Shibuya LOVEZ/i].map((re) => ({
  re,
  name: re.source.replace(/\\/g, ""),
}));
const UNKNOWN_VENUE = { name: "会場未確認", prefecture: null, city: null, note: "取込時に会場情報がなかったイベントです。管理画面で修正してください。" };
/** Prefecture / city of venues (the venue sheet only carries names). Unknown ones stay empty for the admin to fill in. */
const VENUE_LOCATIONS = {
  "Spotify O-EAST": ["東京都", "渋谷区"], "Spotify O-WEST": ["東京都", "渋谷区"], "Spotify O-nest": ["東京都", "渋谷区"],
  "Spotify O-Crest": ["東京都", "渋谷区"], "duo MUSIC EXCHANGE": ["東京都", "渋谷区"], "club asia": ["東京都", "渋谷区"],
  harevutai: ["東京都", "渋谷区"], "Veats SHIBUYA": ["東京都", "渋谷区"], "Shibuya LOVEZ": ["東京都", "渋谷区"],
  WOMBLIVE: ["東京都", "渋谷区"], 代官山UNIT: ["東京都", "渋谷区"], "SHIBUYA WWW": ["東京都", "渋谷区"],
  "SHIBUYA WWWX": ["東京都", "渋谷区"], "SHIBUYA PLEASURE PLEASURE": ["東京都", "渋谷区"], 渋谷音楽堂: ["東京都", "渋谷区"],
  // 会場シートにのみある行（特典会・チェキ会など）
  "TKPガーデンシティ渋谷": ["東京都", "渋谷区"], "ふれあい貸し会議室 渋谷No.77": ["東京都", "渋谷区"],
  渋谷近未来会館: ["東京都", "渋谷区"], "渋谷CLUB QUATTRO": ["東京都", "渋谷区"], 渋谷ストリームホール: ["東京都", "渋谷区"],
  "shibuya eggman": ["東京都", "渋谷区"], "STAR LOUNGE": ["東京都", "渋谷区"], LIQUIDROOM: ["東京都", "渋谷区"],
  ベルサール渋谷: ["東京都", "渋谷区"], 原宿ストロボカフェ: ["東京都", "渋谷区"], 下北沢シャングリラ: ["東京都", "世田谷区"],
  "KANDA SQUARE HALL": ["東京都", "千代田区"], ベルサール秋葉原: ["東京都", "千代田区"], "Zepp Shinjuku": ["東京都", "新宿区"],
  "歌舞伎町タワー タワーステージ": ["東京都", "新宿区"], 新宿LOFT: ["東京都", "新宿区"], 新宿WALLY: ["東京都", "新宿区"],
  "EX THEATER ROPPONGI": ["東京都", "港区"], 品川ステラボール: ["東京都", "港区"], 品川インターシティホール: ["東京都", "港区"],
  "白金高輪SELENE b2": ["東京都", "港区"], "GARDEN新木場FACTORY": ["東京都", "江東区"], "Zepp Divercity": ["東京都", "江東区"],
  お台場青海地区P区画: ["東京都", "江東区"], お台場青海地区R区画: ["東京都", "江東区"], TFTホール: ["東京都", "江東区"],
  // ダイバーシティ東京プラザ 2F（タワレコ mini ダイバーシティ東京プラザ店）— 2026-06-07 リリイベ
  フェスティバル広場: ["東京都", "江東区"],
  豊洲PIT: ["東京都", "江東区"], "東京キネマ倶楽部": ["東京都", "豊島区"], "Music Restaurant APEXIA": ["東京都", "豊島区"],
  "大塚FUTURE:": ["東京都", "豊島区"], ラクーアガーデンステージ: ["東京都", "豊島区"], 日暮里ネコシアター: ["東京都", "荒川区"],
  "赤羽ReNY alpha": ["東京都", "北区"], "Zepp Haneda": ["東京都", "大田区"], 五反田BLAZE: ["東京都", "品川区"],
  町田市立総合体育館: ["東京都", "町田市"], 代々木公園特設ステージ: ["東京都", "渋谷区"],
  "LaLa arena TOKYO-BAY": ["千葉県", "船橋市"], "幕張メッセ 7-8ホール": ["千葉県", "千葉市"], 海浜幕張公園: ["千葉県", "千葉市"],
  稲毛海浜公園野外音楽堂: ["千葉県", "千葉市"], "SUPERNOVA KAWASAKI": ["神奈川県", "川崎市"], 横浜1000CLUB: ["神奈川県", "横浜市"],
  "KT Zepp Yokohama": ["神奈川県", "横浜市"], 三崎公園野外音楽堂: ["神奈川県", "横須賀市"],
  "HEAVEN'S ROCK さいたま新都心 VJ-3": ["埼玉県", "さいたま市"], 埼玉スタジアム2002野外特設会場: ["埼玉県", "さいたま市"],
  群馬会館: ["群馬県", "前橋市"], 山中湖交流プラザきらら: ["山梨県", "南都留郡山中湖村"], 安平町ときわ公園: ["北海道", "安平郡安平町"],
  "SYNC north": ["北海道", "札幌市"], アメリカ村BEYOND: ["大阪府", "大阪市"], "FAN J twice": ["大阪府", "大阪市"],
  "LIVE SQUARE 2nd LINE": ["大阪府", "大阪市"], "KYOTO MUSE": ["京都府", "京都市"], "Electric Lady Land": ["愛知県", "名古屋市"],
  "ell.FITS ALL": ["愛知県", "名古屋市"], DIVA: ["愛知県", "名古屋市"], "X-HALL": ["愛知県", "名古屋市"],
  "DIAMOND HALL": ["愛知県", "名古屋市"], "RAD NINE": ["愛知県", "名古屋市"], "NAGOYA ReNY Limited": ["愛知県", "名古屋市"],
  "Aichi Sky Expo": ["愛知県", "常滑市"],
};

/** 単独 (one-man lives, tour dates) or 対バン — the site only tells these two apart (plus その他, never inferred). */
const eventTypeOf = (rec) =>
  rec.time === "単独" || /単独|ワンマン|ツアー|tour|one-man|Anniversary/i.test(rec.name) ? "one_man" : "joint";

const q = (v) => (v === null || v === undefined ? "NULL" : `'${String(v).replaceAll("'", "''")}'`);

const venueOf = (name) => {
  if (!name) return UNKNOWN_VENUE;
  const [prefecture, city] = VENUE_LOCATIONS[name] ?? [];
  return { name, prefecture: prefecture ?? null, city: city ?? null, note: null };
};
const titleVenue = (title) => VENUE_RULES.find((r) => r.re.test(title))?.name ?? null;

/**
 * Per-stage corrections for events whose stages were not all at the venue the venue sheet lists
 * (it has one row per event). Key: "<ライブ名>@<first date>"; values are indexed by stage order.
 */
const STAGE_FIXES = {
  // Ms.BOX (No.115) was at Spotify O-WEST and Mr.BOX (No.116) at duo MUSIC EXCHANGE.
  "Mr.&Ms.BOX!!!@2026-09-18": { venues: ["Spotify O-WEST", "duo MUSIC EXCHANGE"], labels: ["Ms.BOX", "Mr.BOX"] },
};

/**
 * Events whose extra rows are not another stage but more sets on the same stage. Every row stays its own
 * appearance (labelled 1本目 / 2本目 …, own 持ち時間 / SE / setlist); the sets after the first are flagged
 * same_stage = 1 so the site shows them in their own boxes but counts them as one stage.
 * Key: "<ライブ名>@<date>" (〜 and ～ are treated alike).
 */
const unifyDashes = (s) => s.replace(/[〜～]/g, "～");
const SAME_STAGE_SETS = new Set(
  [
    "Blooming Day vol.2 -Valentine-@2026-02-14",
    "Blooming Night vol.3 - EARLY SUMMER -@2026-06-18",
    "でびぱっぱ夏祭2026～東の陣～@2026-08-22",
  ].map(unifyDashes),
);
const sameStageKey = (name, date) => unifyDashes(`${name}@${date}`);
const minutesOf = (rec) => (/^\d+$/.test(rec.time) ? Number(rec.time) : null);

const venuesNeeded = new Map();
const events = [];
const appearances = [];
const setlistRows = [];
let EVENT_ID = 1000;
// Numbered rows keep the ids they always had (10001… in sheet order); stages that only exist as a
// continuation row get ids after them, then the venue-sheet-only events, so earlier ids never shift.
let nextAppId = 10001;
for (const rec of records.filter((r) => !r.continuation)) rec.appId = nextAppId++;
for (const rec of records.filter((r) => r.continuation)) rec.appId = nextAppId++;

const appliedFixes = [];
const sameStageSets = new Set();

for (const group of ordered) {
  const first = group.records[0];
  const fix = STAGE_FIXES[`${group.name}@${group.date}`];
  if (fix) {
    group.records.forEach((rec, i) => {
      if (fix.venues?.[i]) rec.venue = fix.venues[i];
    });
    appliedFixes.push(`${group.name} ${group.date}: ${group.records.map((r, i) => `${fix.labels?.[i] ?? i + 1} @ ${r.venue}`).join(", ")}`);
  }
  // The event's venue is the venue of its first stage; stages at another venue carry their own venue_id.
  const venueName = group.records.find((r) => r.venue)?.venue ?? titleVenue(group.name);
  const venue = venueOf(venueName);
  venuesNeeded.set(venue.name, venue);
  const eventId = ++EVENT_ID;
  events.push({
    id: eventId,
    title: group.name,
    type: eventTypeOf(first),
    date: group.date,
    venue: venue.name,
  });

  // Sets on the same stage (SAME_STAGE_SETS) are labelled 1本目 / 2本目 … and all but the first flagged.
  const stageKey = sameStageKey(group.name, group.date);
  const sameStage = SAME_STAGE_SETS.has(stageKey);
  if (sameStage) sameStageSets.add(stageKey);

  group.records.forEach((rec, i) => {
    const multiple = group.records.length > 1;
    const label = fix?.labels?.[i] ?? (!multiple ? null : sameStage ? `${i + 1}本目` : `${i + 1}回目`);
    const minutes = minutesOf(rec);
    const note = rec.time && minutes === null ? `持ち時間: ${rec.time}` : null;
    let stageVenue = null;
    if (rec.venue && rec.venue !== venue.name) {
      stageVenue = rec.venue;
      venuesNeeded.set(stageVenue, venueOf(stageVenue));
    }
    const appId = rec.appId;
    appearances.push({
      id: appId,
      event_id: eventId,
      position: i,
      label,
      date: rec.date,
      stage_minutes: minutes,
      uses_se: rec.se === "〇" ? 1 : rec.se === "×" ? 0 : null,
      note,
      stage_venue: stageVenue,
      same_stage: sameStage && i > 0 ? 1 : 0,
      source_no: rec.no,
    });
    rec.items.forEach((item, position) => setlistRows.push({ appId, position, ...item }));
  });
}

// Entries of the venue sheet without a setlist-sheet row (オフ会, 特典会, …) are events of kind その他 with
// one appearance and no 持ち時間 / setlist. They follow the setlist-sheet events in sheet order, so their
// ids only ever grow.
const otherEvents = [];
for (const entry of venueOnly) {
  const venue = venueOf(entry.venue);
  venuesNeeded.set(venue.name, venue);
  const eventId = ++EVENT_ID;
  const appId = nextAppId++;
  events.push({ id: eventId, title: entry.name, type: "other", date: entry.date, venue: venue.name });
  appearances.push({
    id: appId,
    event_id: eventId,
    position: 0,
    label: null,
    date: entry.date,
    stage_minutes: null,
    uses_se: null,
    note: null,
    stage_venue: null,
    same_stage: 0,
    source_no: null,
  });
  otherEvents.push(`${entry.date} ${entry.name} @ ${venue.name} (event ${eventId}, appearance ${appId})`);
}

/* ---------- emit SQL ---------- */

// --appearances-from ID: emit only appearances with that id or higher (stages added to the sheet
// after a database was imported) as a file that is safe to apply to that database.
const appearancesFrom = flag("--appearances-from") ? Number(flag("--appearances-from")) : null;
if (appearancesFrom !== null && !Number.isInteger(appearancesFrom)) throw new Error("--appearances-from needs an appearance id");
const emitted = appearancesFrom === null ? appearances : appearances.filter((a) => a.id >= appearancesFrom);
const emittedIds = new Set(emitted.map((a) => a.id));
const emittedRows = appearancesFrom === null ? setlistRows : setlistRows.filter((r) => emittedIds.has(r.appId));

const lines = [];
lines.push(`-- Generated by scripts/import-sheet.mjs on ${new Date().toISOString().slice(0, 10)}`);
lines.push(`-- Source: ${source}`);
if (appearancesFrom === null) {
  lines.push(`-- Year: ${year}  —  events: ${events.length}, appearances: ${appearances.length}, setlist rows: ${setlistRows.length}`);
  lines.push("-- Ids are explicit (events from 1001, appearances from 10001) so the file is reproducible.");
} else {
  lines.push(`-- Year: ${year}  —  appearances from ${appearancesFrom} only: ${emitted.length} appearances, ${emittedRows.length} setlist rows.`);
  lines.push("-- A database imported from the full file already contains them (INSERT OR IGNORE / NOT EXISTS make this a no-op there).");
}
lines.push("-- Apply with: npm run db:import  (local)  /  npm run db:import -- --remote  (production)");
lines.push("");

const APPEARANCE_COLUMNS = "(id, event_id, position, label, event_date, stage_minutes, uses_se, note, venue_id, same_stage)";
const appearanceInsert = (a) => {
  const venueId = a.stage_venue ? `(SELECT id FROM venues WHERE name = ${q(a.stage_venue)})` : "NULL";
  return `${a.id}, ${a.event_id}, ${a.position}, ${q(a.label)}, ${q(a.date)}, ${a.stage_minutes ?? "NULL"}, ${a.uses_se ?? "NULL"}, ${q(a.note)}, ${venueId}, ${a.same_stage}`;
};
const SETLIST_INSERT = "INSERT INTO setlist_items (appearance_id, position, title, section, note)";

if (appearancesFrom === null) {
  lines.push("-- venues that do not exist yet (prefecture / city only where known)");
  for (const v of venuesNeeded.values()) {
    lines.push(
      `INSERT INTO venues (name, prefecture, city, note)\nSELECT ${q(v.name)}, ${q(v.prefecture)}, ${q(v.city)}, ${q(v.note ?? null)}\nWHERE NOT EXISTS (SELECT 1 FROM venues WHERE name = ${q(v.name)});`,
    );
  }
  lines.push("");
  lines.push("-- events (venue resolved by name)");
  for (const e of events) {
    lines.push(
      `INSERT INTO events (id, title, event_type, event_date, venue_id)\nSELECT ${e.id}, ${q(e.title)}, ${q(e.type)}, ${q(e.date)}, (SELECT id FROM venues WHERE name = ${q(e.venue)});`,
    );
  }
  lines.push("");
  lines.push("-- appearances (one per stage / set; venue_id only when the stage is at another venue than the event, same_stage = 1 for a further set on the same stage)");
  for (const a of emitted) {
    lines.push(`INSERT INTO appearances ${APPEARANCE_COLUMNS}\nVALUES (${appearanceInsert(a)});`);
  }
  lines.push("");
  lines.push("-- setlist rows");
  const chunk = 200;
  for (let i = 0; i < emittedRows.length; i += chunk) {
    const values = emittedRows
      .slice(i, i + chunk)
      .map((r) => `(${r.appId}, ${r.position}, ${q(r.title)}, ${q(r.section)}, ${q(r.note)})`);
    lines.push(`${SETLIST_INSERT}\nVALUES\n${values.join(",\n")};`);
  }
} else {
  // Events the emitted appearances belong to (new ones, e.g. from the venue sheet) and their venues.
  const emittedEvents = events.filter((e) => emitted.some((a) => a.event_id === e.id));
  const emittedVenues = new Map(emittedEvents.map((e) => [e.venue, venuesNeeded.get(e.venue)]));
  lines.push("-- venues of the events added after the first import (only when missing)");
  for (const v of emittedVenues.values()) {
    if (!v) continue;
    lines.push(
      `INSERT INTO venues (name, prefecture, city, note)\nSELECT ${q(v.name)}, ${q(v.prefecture)}, ${q(v.city)}, ${q(v.note ?? null)}\nWHERE NOT EXISTS (SELECT 1 FROM venues WHERE name = ${q(v.name)});`,
    );
  }
  lines.push("");
  lines.push("-- events added after the first import (events that exist already are left as they are)");
  for (const e of emittedEvents) {
    lines.push(
      `INSERT OR IGNORE INTO events (id, title, event_type, event_date, venue_id)\nSELECT ${e.id}, ${q(e.title)}, ${q(e.type)}, ${q(e.date)}, (SELECT id FROM venues WHERE name = ${q(e.venue)});`,
    );
  }
  lines.push("");
  // Stages of the same events that were imported earlier get the position / label of a fresh import
  // ("1回目" once a second stage exists).
  lines.push("-- stages imported earlier: position / label / same_stage as in a fresh import");
  const earlier = appearances.filter((a) => a.id < appearancesFrom && emitted.some((e) => e.event_id === a.event_id));
  for (const a of earlier) {
    lines.push(
      `UPDATE appearances SET position = ${a.position}, label = ${q(a.label)}, same_stage = ${a.same_stage} WHERE id = ${a.id} AND event_id = ${a.event_id};`,
    );
  }
  lines.push("");
  lines.push("-- appearances added after the first import");
  for (const a of emitted) {
    lines.push(`INSERT OR IGNORE INTO appearances ${APPEARANCE_COLUMNS}\nVALUES (${appearanceInsert(a)});`);
  }
  lines.push("");
  lines.push("-- their setlist rows (one statement per row so a re-run inserts nothing)");
  for (const r of emittedRows) {
    lines.push(
      `${SETLIST_INSERT}\nSELECT ${r.appId}, ${r.position}, ${q(r.title)}, ${q(r.section)}, ${q(r.note)}\nWHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = ${r.appId} AND position = ${r.position});`,
    );
  }
}
lines.push("");
lines.push("-- song master");
const titles = [...new Set(setlistRows.filter((r) => r.section !== "mc" && r.title).map((r) => r.title))].sort();
const emittedTitles = appearancesFrom === null ? titles : [...new Set(emittedRows.filter((r) => r.section !== "mc" && r.title).map((r) => r.title))].sort();
const chunk = 200;
for (let i = 0; i < emittedTitles.length; i += chunk) {
  lines.push(`INSERT INTO songs (title) VALUES\n${emittedTitles.slice(i, i + chunk).map((t) => `(${q(t)})`).join(",\n")}\nON CONFLICT(title) DO NOTHING;`);
}
lines.push("");

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, lines.join("\n"), "utf8");

/* ---------- report ---------- */

const multi = groups.filter((g) => g.records.length > 1 && !SAME_STAGE_SETS.has(sameStageKey(g.name, g.date)));
const multiDay = groups.filter((g) => g.continues);
const unknown = events.filter((e) => e.venue === UNKNOWN_VENUE.name);
const staged = appearances.filter((a) => a.stage_venue);
const typeCounts = events.reduce((acc, e) => ((acc[e.type] = (acc[e.type] ?? 0) + 1), acc), {});
const matchKinds = records.reduce((acc, r) => ((acc[r.match ?? "none"] = (acc[r.match ?? "none"] ?? 0) + 1), acc), {});
console.log(`setlist sheet: "${setlistSheet.name}"`);
console.log(`year ${year}: ${records.length} records → ${events.length} events (ids 1001–${1000 + events.length}), ${appearances.length} appearances, ${setlistRows.length} setlist rows, ${titles.length} unique songs`);
console.log(`venue matches: ${Object.entries(matchKinds).map(([k, v]) => `${k}=${v}`).join(" ")}`);
console.log(`event types: ${Object.entries(typeCounts).map(([k, v]) => `${k}=${v}`).join(" ")}`);
console.log(`events with several stages on the same day: ${multi.length}`);
for (const g of multi) console.log(`  - ${g.name} ${g.date}: ${g.records.length} stages`);
console.log(`several sets on the same stage, one stage with one appearance per set (SAME_STAGE_SETS): ${sameStageSets.size}`);
for (const key of sameStageSets) console.log(`  - ${key}: ${groups.find((g) => sameStageKey(g.name, g.date) === key).records.length} sets`);
for (const key of SAME_STAGE_SETS) {
  if (!sameStageSets.has(key)) warnings.push(`SAME_STAGE_SETS: no event "${key}" in the sheet`);
}
const continuations = appearances.filter((a) => a.source_no === null);
console.log(`second stages from continuation rows (no No. in the sheet): ${continuations.length}`);
for (const a of continuations) {
  const songs = setlistRows.filter((r) => r.appId === a.id && r.section !== "mc").length;
  console.log(`  - ${events.find((e) => e.id === a.event_id).title} ${a.date} ${a.label ?? ""} (id ${a.id}): ${a.stage_minutes ?? "?"} min, ${songs} songs`);
}
console.log(`events spanning several days, registered as one event per day (+${multiDay.length} events):`);
for (const g of multiDay) console.log(`  - ${g.name} ${g.date} (id ${events.find((e) => e.title === g.name && e.date === g.date)?.id})`);
console.log(`stages at another venue than their event: ${staged.length}`);
for (const a of staged) console.log(`  - ${events.find((e) => e.id === a.event_id).title} ${a.date.slice(5)} ${a.label ?? ""} @ ${a.stage_venue}`);
console.log(`stage fixes applied (STAGE_FIXES): ${appliedFixes.length}`);
for (const line of appliedFixes) console.log(`  - ${line}`);
console.log(`venues used: ${venuesNeeded.size} (without prefecture: ${[...venuesNeeded.values()].filter((v) => !v.prefecture).map((v) => v.name).join(", ") || "none"})`);
console.log(`events placed in "${UNKNOWN_VENUE.name}": ${unknown.length}${unknown.length ? " → " + unknown.map((e) => `${e.date.slice(5)} ${e.title}`).join(", ") : ""}`);
console.log(`venue sheet only, registered as その他 (no 持ち時間 / setlist): ${otherEvents.length}`);
for (const line of otherEvents) console.log(`  - ${line}`);
console.log(`wrote ${outPath}`);
if (warnings.length) {
  console.log(`\nwarnings (${warnings.length}):`);
  for (const w of warnings) console.log(`  ! ${w}`);
}
