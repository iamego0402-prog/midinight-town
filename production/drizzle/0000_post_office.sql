CREATE TABLE visitors (id INTEGER PRIMARY KEY, visitor_key TEXT NOT NULL UNIQUE, created INTEGER NOT NULL, seen INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX by_activity ON visitors(seen);
--> statement-breakpoint
CREATE TABLE ornaments (id INTEGER PRIMARY KEY, visitor INTEGER NOT NULL, day TEXT NOT NULL, created INTEGER NOT NULL, revision INTEGER NOT NULL DEFAULT 1, payload TEXT, UNIQUE(visitor,day));
--> statement-breakpoint
CREATE INDEX by_day ON ornaments(day);
--> statement-breakpoint
CREATE TABLE votes (visitor INTEGER NOT NULL, post INTEGER NOT NULL, PRIMARY KEY(visitor,post));
--> statement-breakpoint
CREATE TABLE messages (id INTEGER PRIMARY KEY AUTOINCREMENT, visitor INTEGER NOT NULL, name TEXT NOT NULL, icon TEXT NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX by_sender ON messages(visitor,at);
--> statement-breakpoint
CREATE TABLE letters (reader INTEGER NOT NULL, year INTEGER NOT NULL, pin INTEGER, house INTEGER NOT NULL, opened INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(reader,year));
--> statement-breakpoint
CREATE INDEX by_delivery ON letters(year,pin);
