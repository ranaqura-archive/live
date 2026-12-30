export const SITE = {
  name: "ラナキュラ LIVE ARCHIVE",
  shortName: "RANAQURA LIVE ARCHIVE",
  description:
    "ラナキュラのライブ情報（イベント・会場・持ち時間・セットリスト）をみんなで記録するファンデータベース。",
  tagline: "冒険の旅は今君と始まる",
  greeting: "Hello, World!",
  official: {
    site: "https://www.ranaqura.com",
    x: "https://x.com/ranaqura_info",
    youtube: "https://www.youtube.com/@ranaqura0610",
  },
  // Set this after creating the GitHub repository.
  repoUrl: "https://github.com/your-name/ranaqura-live-archive",
} as const;

/** Member colour accents, in a fixed order for cycling through headings. */
export const ACCENTS = [
  "var(--color-mc-red)",
  "var(--color-mc-orange)",
  "var(--color-mc-yellow)",
  "var(--color-mc-sky)",
  "var(--color-mc-purple)",
  "var(--color-mc-pink)",
  "var(--color-mc-red)",
  "var(--color-mc-sky)",
] as const;
