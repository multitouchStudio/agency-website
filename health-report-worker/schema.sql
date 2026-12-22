CREATE TABLE IF NOT EXISTS reservations (
 id TEXT PRIMARY KEY, day TEXT NOT NULL, month TEXT NOT NULL, recipient TEXT NOT NULL,
 UNIQUE(day, recipient)
);
CREATE INDEX IF NOT EXISTS reservations_month ON reservations(month);
