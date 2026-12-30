-- Optional seed data (publicly available info only). Apply with:
--   npm run db:seed              (local)
--   npm run db:seed -- --remote  (production, after deploying)
-- Tracked in the d1_seeds table so it only runs once. Every row is editable from /admin.

INSERT INTO songs (title) VALUES
  ('"Hello,World!"'),
  ('WORLD ADVENTURE'),
  ('えんどれす・しみゅれ〜しょん！'),
  ('フューチャークエスト！'),
  ('革命的シジー'),
  ('輝く道の先へ'),
  ('嘘恋メモリアル'),
  ('ストロベリーソルト'),
  ('夏色ドラマチック'),
  ('runners'),
  ('サマー・サマー・サマー！');

INSERT INTO venues (name, prefecture, city) VALUES
  ('Spotify O-EAST', '東京都', '渋谷区'),
  ('duo MUSIC EXCHANGE', '東京都', '渋谷区'),
  ('club asia', '東京都', '渋谷区'),
  ('harevutai', '東京都', '渋谷区'),
  ('Veats SHIBUYA', '東京都', '渋谷区');

INSERT INTO events (title, event_type, event_date, open_time, start_time, venue_id, ticket_price, official_url)
SELECT 'ラナキュラワンマンライブ2027「ハッピーニューラナキュラっ！」', 'one_man', '2027-01-12', '17:30', '18:30', id,
       'Sチケット 8,000円 / Aチケット 2,000円', 'https://www.ranaqura.com'
FROM venues WHERE name = 'Spotify O-EAST';

INSERT INTO appearances (event_id, position, label, event_date)
SELECT id, 0, NULL, '2027-01-12' FROM events
WHERE title = 'ラナキュラワンマンライブ2027「ハッピーニューラナキュラっ！」';
