export interface RecordTarget {
  /** Display name. Also the stable key stored in my_records.target_key (no reading has to be guessed this way). */
  key: string;
  /** Background class of the colour dot; spelled out so Tailwind sees every class. */
  dot: string;
}

/** The seven members, in the order of the colour tokens in app/globals.css. */
export const MEMBERS: readonly RecordTarget[] = [
  { key: "あみ乃", dot: "bg-mc-red" },
  { key: "黒木いろ", dot: "bg-mc-yellow" },
  { key: "三真るい", dot: "bg-mc-white" },
  { key: "百瀬あぐり", dot: "bg-mc-pink" },
  { key: "藍川さな", dot: "bg-mc-sky" },
  { key: "塩望ももこ", dot: "bg-mc-purple" },
  { key: "平野七夕", dot: "bg-mc-orange" },
];

/** Group shots (2ショット, 全員囲み …) are counted in one row instead of per member. */
export const GROUP_TARGET: RecordTarget = { key: "囲み", dot: "rainbow-line" };

/** What a visitor can record cheki / photo / video counts for. */
export const RECORD_TARGETS: readonly RecordTarget[] = [...MEMBERS, GROUP_TARGET];
export const RECORD_TARGET_KEYS: readonly string[] = RECORD_TARGETS.map((t) => t.key);

export function isRecordTargetKey(value: string): boolean {
  return RECORD_TARGET_KEYS.includes(value);
}
