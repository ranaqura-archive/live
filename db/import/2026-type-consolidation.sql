-- Event kinds are consolidated into 単独 (one_man) / 対バン (joint) / その他 (other): festivals now count as
-- 対バン and tour dates as 単独. Idempotent. A database imported from the current 2026-setlists.sql already
-- has these values except for the events added by 2026-split-days.sql, which still carry the former kinds.
-- The CHECK constraint of events.event_type keeps accepting fes / tour: narrowing it would mean rebuilding a
-- table that other tables reference with ON DELETE CASCADE, and the application only writes the three kinds.
-- Apply with: npm run db:import  (local)  /  npm run db:import -- --remote  (production)

UPDATE events SET event_type = 'joint' WHERE event_type = 'fes';
UPDATE events SET event_type = 'one_man' WHERE event_type = 'tour';
