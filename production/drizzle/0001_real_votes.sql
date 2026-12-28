CREATE TABLE pin_votes (visitor INTEGER NOT NULL, post INTEGER NOT NULL, PRIMARY KEY(visitor,post));
--> statement-breakpoint
CREATE INDEX by_ornament ON pin_votes(post);
