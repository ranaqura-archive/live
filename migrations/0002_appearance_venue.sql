-- A stage may be at another venue than its event (festivals that move between satellite venues per day).
-- NULL = the stage is at the event's venue.
ALTER TABLE appearances ADD COLUMN venue_id INTEGER REFERENCES venues (id);

CREATE INDEX IF NOT EXISTS idx_appearances_venue ON appearances (venue_id);
