CREATE TABLE rooms (code TEXT PRIMARY KEY, rev INTEGER NOT NULL, stamp INTEGER NOT NULL, state TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX expiry ON rooms(stamp);
