-- Stages registered as "2回目" by 2026-stage-continuations.sql that are in fact more sets on the same stage
-- (Blooming Day vol.2 -Valentine- / Blooming Night vol.3 - EARLY SUMMER - / でびぱっぱ夏祭2026〜東の陣〜).
-- The event has one stage again: 持ち時間 = both sets, SE = used by any set, and the setlist of the
-- second row follows the first one after an MC row that marks the second set.
-- Safe to run more than once. A database imported from the current 2026-setlists.sql already has this state
-- (the file only undoes what 2026-stage-continuations.sql adds there).
-- Apply with: npm run db:import  (local)  /  npm run db:import -- --remote  (production)

-- the "2回目" stages are not stages (their setlist rows follow by ON DELETE CASCADE)
DELETE FROM setlist_items WHERE appearance_id IN (10161, 10162, 10165);
DELETE FROM appearances WHERE id IN (10161, 10162, 10165);

-- the remaining stage: a single stage again
UPDATE appearances
SET position = 0, label = NULL, stage_minutes = 35, uses_se = 1,
    note = '同一ステージで2ライブ: 1本目 10分・SEなし / 2本目 25分・SEあり'
WHERE id = 10020 AND event_id = 1020;
UPDATE appearances
SET position = 0, label = NULL, stage_minutes = 35, uses_se = 1,
    note = '同一ステージで2ライブ: 1本目 10分・SEなし / 2本目 25分・SEあり'
WHERE id = 10078 AND event_id = 1076;
UPDATE appearances
SET position = 0, label = NULL, stage_minutes = 35, uses_se = 0,
    note = '同一ステージで2ライブ: 1本目 15分・SEなし / 2本目 20分・SEなし'
WHERE id = 10107 AND event_id = 1103;

-- the second sets after the first ones (one statement per row so a re-run inserts nothing)
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10020, 3, '', 'mc', 'ここから2本目（25分・SEあり）'
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10020 AND position = 3);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10020, 4, '革命的シナジー', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10020 AND position = 4);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10020, 5, '異次元OVER', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10020 AND position = 5);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10020, 6, 'ストロベリーソルト', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10020 AND position = 6);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10020, 7, '輝く道の先へ', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10020 AND position = 7);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10020, 8, '夏色ドラマチック', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10020 AND position = 8);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10020, 9, '君と星のディスカバリー', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10020 AND position = 9);

INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10078, 2, '', 'mc', 'ここから2本目（25分・SEあり）'
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10078 AND position = 2);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10078, 3, '革命的シナジー', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10078 AND position = 3);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10078, 4, 'フューチャークエスト!', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10078 AND position = 4);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10078, 5, '', 'mc', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10078 AND position = 5);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10078, 6, 'サマー・サマー・サマー！', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10078 AND position = 6);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10078, 7, '君と過ごした夏空のエナジー', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10078 AND position = 7);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10078, 8, '君と星のディスカバリー', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10078 AND position = 8);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10078, 9, 'ヒカリアレ', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10078 AND position = 9);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10078, 10, '夏色ドラマチック', 'main', '全体'
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10078 AND position = 10);

INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10107, 4, '', 'mc', 'ここから2本目（20分・SEなし）'
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10107 AND position = 4);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10107, 5, 'ワタシ至上アスピレーション', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10107 AND position = 5);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10107, 6, '異次元OVER', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10107 AND position = 6);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10107, 7, 'キミイロCOLOR', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10107 AND position = 7);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10107, 8, '夏色ドラマチック', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10107 AND position = 8);
INSERT INTO setlist_items (appearance_id, position, title, section, note)
SELECT 10107, 9, '君と星のディスカバリー', 'main', NULL
WHERE NOT EXISTS (SELECT 1 FROM setlist_items WHERE appearance_id = 10107 AND position = 9);
