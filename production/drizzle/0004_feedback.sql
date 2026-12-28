CREATE TABLE feedback (
 id INTEGER PRIMARY KEY,
 visitor INTEGER NOT NULL,
 at INTEGER NOT NULL,
 text TEXT NOT NULL CHECK(length(text) BETWEEN 1 AND 500)
);
CREATE INDEX feedback_visitor_time ON feedback(visitor,at);
CREATE INDEX feedback_time ON feedback(at,id);
