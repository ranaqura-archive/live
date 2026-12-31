-- Corrections to data already imported by 2026-setlists.sql (that file contains them too, for fresh databases).
-- Applied once by `npm run db:import` (tracked in d1_imports) and safe to run in any state.

-- Mr.&Ms.BOX!!! (2026-09-18): the two stages were at different venues.
-- Ms.BOX (sheet No.115) at Spotify O-WEST, Mr.BOX (No.116) at duo MUSIC EXCHANGE.
UPDATE events SET venue_id = (SELECT id FROM venues WHERE name = 'Spotify O-WEST') WHERE id = 1111;
UPDATE appearances SET label = 'Ms.BOX', venue_id = NULL WHERE id = 10115;
UPDATE appearances SET label = 'Mr.BOX', venue_id = (SELECT id FROM venues WHERE name = 'duo MUSIC EXCHANGE') WHERE id = 10116;
