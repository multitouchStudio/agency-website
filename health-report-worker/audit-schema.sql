CREATE TABLE IF NOT EXISTS audit_reservations (
    id TEXT PRIMARY KEY,
    day TEXT NOT NULL,
    month TEXT NOT NULL,
    visitor TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS audit_reservations_day_visitor ON audit_reservations(day, visitor);
CREATE INDEX IF NOT EXISTS audit_reservations_month ON audit_reservations(month);
