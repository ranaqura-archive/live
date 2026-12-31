-- Events that span several days used to be one event with a stage per day (DAY1 / DAY2).
-- They are now one event per day: the first day keeps the existing event (same id, so links stay
-- valid) and each later day becomes a new event that takes over its stage. The new ids are the
-- ones a fresh import of 2026-setlists.sql assigns, so this file is a no-op on a fresh database
-- and every statement is a no-op once applied.

-- IDORISE!! FESTIVAL 2026: 2026-03-08 @ WOMBLIVE
INSERT INTO events (id, title, event_type, event_date, venue_id)
SELECT 1153, e.title, e.event_type, a.event_date, COALESCE(a.venue_id, e.venue_id)
FROM events e JOIN appearances a ON a.id = 10031
WHERE e.id = 1030 AND NOT EXISTS (SELECT 1 FROM events WHERE id = 1153);
UPDATE appearances SET event_id = 1153, position = 0, label = NULL, venue_id = NULL WHERE id = 10031 AND event_id = 1030;
UPDATE setlist_proposals SET event_id = 1153 WHERE appearance_id = 10031;
UPDATE appearances SET label = NULL WHERE event_id = 1030 AND label = 'DAY1';

-- MAWALOOP 2026: 2026-05-10 @ FAN J twice
INSERT INTO events (id, title, event_type, event_date, venue_id)
SELECT 1154, e.title, e.event_type, a.event_date, COALESCE(a.venue_id, e.venue_id)
FROM events e JOIN appearances a ON a.id = 10061
WHERE e.id = 1059 AND NOT EXISTS (SELECT 1 FROM events WHERE id = 1154);
UPDATE appearances SET event_id = 1154, position = 0, label = NULL, venue_id = NULL WHERE id = 10061 AND event_id = 1059;
UPDATE setlist_proposals SET event_id = 1154 WHERE appearance_id = 10061;
UPDATE appearances SET label = NULL WHERE event_id = 1059 AND label = 'DAY1';

-- TOKYO IDOL FESTIVAL 2026: 2026-08-02 @ お台場青海地区P区画
INSERT INTO events (id, title, event_type, event_date, venue_id)
SELECT 1155, e.title, e.event_type, a.event_date, COALESCE(a.venue_id, e.venue_id)
FROM events e JOIN appearances a ON a.id = 10099
WHERE e.id = 1096 AND NOT EXISTS (SELECT 1 FROM events WHERE id = 1155);
UPDATE appearances SET event_id = 1155, position = 0, label = NULL, venue_id = NULL WHERE id = 10099 AND event_id = 1096;
UPDATE setlist_proposals SET event_id = 1155 WHERE appearance_id = 10099;
UPDATE appearances SET label = NULL WHERE event_id = 1096 AND label = 'DAY1';

-- IDOL SUMMER JUNGLE 2026: 2026-08-09 @ お台場青海地区R区画
INSERT INTO events (id, title, event_type, event_date, venue_id)
SELECT 1156, e.title, e.event_type, a.event_date, COALESCE(a.venue_id, e.venue_id)
FROM events e JOIN appearances a ON a.id = 10101
WHERE e.id = 1097 AND NOT EXISTS (SELECT 1 FROM events WHERE id = 1156);
UPDATE appearances SET event_id = 1156, position = 0, label = NULL, venue_id = NULL WHERE id = 10101 AND event_id = 1097;
UPDATE setlist_proposals SET event_id = 1156 WHERE appearance_id = 10101;
UPDATE appearances SET label = NULL WHERE event_id = 1097 AND label = 'DAY1';

-- SPARK 2026: 2026-09-22 @ 山中湖交流プラザきらら
INSERT INTO events (id, title, event_type, event_date, venue_id)
SELECT 1157, e.title, e.event_type, a.event_date, COALESCE(a.venue_id, e.venue_id)
FROM events e JOIN appearances a ON a.id = 10119
WHERE e.id = 1113 AND NOT EXISTS (SELECT 1 FROM events WHERE id = 1157);
UPDATE appearances SET event_id = 1157, position = 0, label = NULL, venue_id = NULL WHERE id = 10119 AND event_id = 1113;
UPDATE setlist_proposals SET event_id = 1157 WHERE appearance_id = 10119;
UPDATE appearances SET label = NULL WHERE event_id = 1113 AND label = 'DAY1';

-- IDOL HALLOWEEN JAPAN 2026: 2026-10-31 @ 埼玉スタジアム2002野外特設会場
INSERT INTO events (id, title, event_type, event_date, venue_id)
SELECT 1158, e.title, e.event_type, a.event_date, COALESCE(a.venue_id, e.venue_id)
FROM events e JOIN appearances a ON a.id = 10134
WHERE e.id = 1127 AND NOT EXISTS (SELECT 1 FROM events WHERE id = 1158);
UPDATE appearances SET event_id = 1158, position = 0, label = NULL, venue_id = NULL WHERE id = 10134 AND event_id = 1127;
UPDATE setlist_proposals SET event_id = 1158 WHERE appearance_id = 10134;
UPDATE appearances SET label = NULL WHERE event_id = 1127 AND label = 'DAY1';

-- SOUND GARDEN: 2026-11-29 @ NAGOYA ReNY Limited
INSERT INTO events (id, title, event_type, event_date, venue_id)
SELECT 1159, e.title, e.event_type, a.event_date, COALESCE(a.venue_id, e.venue_id)
FROM events e JOIN appearances a ON a.id = 10147
WHERE e.id = 1139 AND NOT EXISTS (SELECT 1 FROM events WHERE id = 1159);
UPDATE appearances SET event_id = 1159, position = 0, label = NULL, venue_id = NULL WHERE id = 10147 AND event_id = 1139;
UPDATE setlist_proposals SET event_id = 1159 WHERE appearance_id = 10147;
UPDATE appearances SET label = NULL WHERE event_id = 1139 AND label = 'DAY1';
