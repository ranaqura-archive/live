-- MY RECORD counts videos next to cheki and photos. Rows that already exist keep 0.
ALTER TABLE my_records ADD COLUMN video INTEGER NOT NULL DEFAULT 0 CHECK (video BETWEEN 0 AND 999);
