-- Preserve IDs (votes, letters and admin records), revisions and tombstones.
-- The migration runner already holds BEGIN IMMEDIATE. Copy before rebuilding
-- the statistics trigger so existing ornaments are not counted twice.
CREATE TABLE ornaments_next (
 id INTEGER PRIMARY KEY,
 visitor INTEGER NOT NULL,
 day TEXT NOT NULL,
 created INTEGER NOT NULL,
 revision INTEGER NOT NULL DEFAULT 1,
 payload TEXT,
 slot INTEGER NOT NULL CHECK(slot IN (1,2,3)),
 UNIQUE(visitor,day,slot)
);
INSERT INTO ornaments_next(id,visitor,day,created,revision,payload,slot)
 SELECT id,visitor,day,created,revision,payload,1 FROM ornaments;
DROP TABLE ornaments;
ALTER TABLE ornaments_next RENAME TO ornaments;
CREATE INDEX by_day ON ornaments(day);
CREATE INDEX console_active ON ornaments(payload IS NOT NULL);
CREATE TRIGGER console_hang AFTER INSERT ON ornaments BEGIN
 INSERT INTO console_totals(h,ornaments) VALUES(new.created/3600000,1)
 ON CONFLICT(h) DO UPDATE SET ornaments=ornaments+1;
END;
