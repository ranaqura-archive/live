-- 2026-stage-merges.sql joined the sets of the same stage into one setlist (separated by an MC row). They are
-- separate sets again, each in its own box: one appearance per set, the ones after the first flagged
-- same_stage = 1 (migration 0003_same_stage.sql), labelled 1本目 / 2本目.
-- Safe to run more than once. A database imported from the current 2026-setlists.sql already has this state
-- (the file only undoes what 2026-stage-continuations.sql / 2026-stage-merges.sql do to it).
-- Apply with: npm run db:import  (local)  /  npm run db:import -- --remote  (production)

-- the first sets: their own 持ち時間 / SE again, without the joined rows
UPDATE appearances
SET position = 0, label = '1本目', stage_minutes = 10, uses_se = 0, note = NULL, same_stage = 0
WHERE id = 10020 AND event_id = 1020;
UPDATE appearances
SET position = 0, label = '1本目', stage_minutes = 10, uses_se = 0, note = NULL, same_stage = 0
WHERE id = 10078 AND event_id = 1076;
UPDATE appearances
SET position = 0, label = '1本目', stage_minutes = 15, uses_se = 0, note = NULL, same_stage = 0
WHERE id = 10107 AND event_id = 1103;
DELETE FROM setlist_items WHERE appearance_id = 10020 AND position >= 3;
DELETE FROM setlist_items WHERE appearance_id = 10078 AND position >= 2;
DELETE FROM setlist_items WHERE appearance_id = 10107 AND position >= 4;

-- the second sets as appearances of their own (same_stage = 1: own box on the site, counted as the same stage)
INSERT OR IGNORE INTO appearances (id, event_id, position, label, event_date, stage_minutes, uses_se, note, venue_id, same_stage)
VALUES (10161, 1020, 1, '2本目', '2026-02-14', 25, 1, NULL, NULL, 1);
INSERT OR IGNORE INTO appearances (id, event_id, position, label, event_date, stage_minutes, uses_se, note, venue_id, same_stage)
VALUES (10162, 1076, 1, '2本目', '2026-06-18', 25, 1, NULL, NULL, 1);
INSERT OR IGNORE INTO appearances (id, event_id, position, label, event_date, stage_minutes, uses_se, note, venue_id, same_stage)
VALUES (10165, 1103, 1, '2本目', '2026-08-22', 20, 0, NULL, NULL, 1);

-- their setlist rows (one statement per row so a re-run inserts nothing)
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10161, 0, '革命的シナジー', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10161 AND position = 0);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10161, 1, '異次元OVER', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10161 AND position = 1);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10161, 2, 'ストロベリーソルト', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10161 AND position = 2);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10161, 3, '輝く道の先へ', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10161 AND position = 3);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10161, 4, '夏色ドラマチック', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10161 AND position = 4);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10161, 5, '君と星のディスカバリー', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10161 AND position = 5);

INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10162, 0, '革命的シナジー', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10162 AND position = 0);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10162, 1, 'フューチャークエスト!', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10162 AND position = 1);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10162, 2, '', 'mc', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10162 AND position = 2);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10162, 3, 'サマー・サマー・サマー！', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10162 AND position = 3);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10162, 4, '君と過ごした夏空のエナジー', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10162 AND position = 4);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10162, 5, '君と星のディスカバリー', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10162 AND position = 5);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10162, 6, 'ヒカリアレ', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10162 AND position = 6);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10162, 7, '夏色ドラマチック', 'main', '全体'
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10162 AND position = 7);

INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10165, 0, 'ワタシ至上アスピレーション', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10165 AND position = 0);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10165, 1, '異次元OVER', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10165 AND position = 1);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10165, 2, 'キミイロCOLOR', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10165 AND position = 2);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10165, 3, '夏色ドラマチック', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10165 AND position = 3);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10165, 4, '君と星のディスカバリー', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10165 AND position = 4);
