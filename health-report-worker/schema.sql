CREATE TABLE IF NOT EXISTS reservations (
 id TEXT PRIMARY KEY, day TEXT NOT NULL, month TEXT NOT NULL, recipient TEXT NOT NULL,
 UNIQUE(day, recipient)
);
CREATE INDEX IF NOT EXISTS reservations_month ON reservations(month);

CREATE TABLE IF NOT EXISTS audit_reservations (
    id TEXT PRIMARY KEY,
    day TEXT NOT NULL,
    month TEXT NOT NULL,
    visitor TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS audit_reservations_day_visitor ON audit_reservations(day, visitor);
CREATE INDEX IF NOT EXISTS audit_reservations_month ON audit_reservations(month);
