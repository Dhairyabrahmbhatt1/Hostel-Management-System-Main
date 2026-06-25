-- ============================================================
--  HMS — Extended Schema (API-First Tables)
--  Run after 001_init.sql / schema.sql
--  All statements are safe to re-run (IF NOT EXISTS)
-- ============================================================

-- ── Payments ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payments (
    payment_id   SERIAL PRIMARY KEY,
    student_id   INTEGER      NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    amount       NUMERIC(10,2) NOT NULL,
    purpose      VARCHAR(100) NOT NULL DEFAULT 'Hostel Fee',
    status       VARCHAR(20)  NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending','paid','failed')),
    payment_date TIMESTAMP,
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ── Attendance ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS attendance (
    attendance_id SERIAL PRIMARY KEY,
    student_id    INTEGER   NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    date          DATE      NOT NULL DEFAULT CURRENT_DATE,
    status        VARCHAR(20) NOT NULL DEFAULT 'present'
                  CHECK (status IN ('present','absent','leave')),
    marked_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (student_id, date)
);

-- ── Visitors ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS visitors (
    visitor_id  SERIAL PRIMARY KEY,
    student_id  INTEGER      NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    name        VARCHAR(120) NOT NULL,
    relation    VARCHAR(60),
    contact     VARCHAR(20),
    check_in    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    check_out   TIMESTAMP,
    approved_by INTEGER      REFERENCES users(id) ON DELETE SET NULL
);

-- ── Inventory ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS inventory (
    item_id   SERIAL PRIMARY KEY,
    name      VARCHAR(120) NOT NULL UNIQUE,
    quantity  INTEGER      NOT NULL DEFAULT 0,
    threshold INTEGER      NOT NULL DEFAULT 5,
    unit      VARCHAR(30)  NOT NULL DEFAULT 'units',
    updated_at TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ── Leave / Gatepass ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS leave_requests (
    leave_id     SERIAL PRIMARY KEY,
    student_id   INTEGER      NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    reason       TEXT         NOT NULL,
    from_date    DATE         NOT NULL,
    to_date      DATE         NOT NULL,
    status       VARCHAR(20)  NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending','approved','rejected')),
    reviewed_by  INTEGER      REFERENCES users(id) ON DELETE SET NULL,
    review_notes TEXT,
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ── Indexes ───────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_payments_student    ON payments(student_id);
CREATE INDEX IF NOT EXISTS idx_attendance_student  ON attendance(student_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date     ON attendance(date);
CREATE INDEX IF NOT EXISTS idx_visitors_student    ON visitors(student_id);
CREATE INDEX IF NOT EXISTS idx_leave_student       ON leave_requests(student_id);
CREATE INDEX IF NOT EXISTS idx_leave_status        ON leave_requests(status);
