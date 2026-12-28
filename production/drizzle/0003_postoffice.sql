CREATE TABLE sealed_letters(
 id INTEGER PRIMARY KEY AUTOINCREMENT, owner INTEGER NOT NULL REFERENCES visitors(id),
 ticket TEXT UNIQUE NOT NULL, day TEXT NOT NULL, created INTEGER NOT NULL, unlock INTEGER NOT NULL,
 pin TEXT NOT NULL, recipient TEXT NOT NULL, sender TEXT NOT NULL, body TEXT NOT NULL,
 rev INTEGER NOT NULL DEFAULT 1, withdrawn INTEGER NOT NULL DEFAULT 0);
CREATE INDEX sealed_outbox ON sealed_letters(owner,day);
CREATE INDEX sealed_public ON sealed_letters(withdrawn,id);
CREATE TABLE sealed_saved(guest INTEGER NOT NULL, letter INTEGER NOT NULL, saved INTEGER NOT NULL, PRIMARY KEY(guest,letter));
CREATE TABLE sealed_flags(guest INTEGER NOT NULL, letter INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(guest,letter));
