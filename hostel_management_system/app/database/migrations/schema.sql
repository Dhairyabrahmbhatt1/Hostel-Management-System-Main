-- ============================================================
-- Hostel Management System — Full Schema (Web Version)
-- Run this once against your PostgreSQL database.
-- psql -U postgres -d hostel_management -f schema.sql
-- ============================================================

-- ── Users ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    id          SERIAL PRIMARY KEY,
    username    VARCHAR(80)  NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,
    role        VARCHAR(20)  NOT NULL CHECK (role IN ('admin', 'warden', 'student')),
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    last_login  TIMESTAMP,
    created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ── Rooms ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS rooms (
    room_id        SERIAL PRIMARY KEY,
    room_no        VARCHAR(20)  NOT NULL UNIQUE,
    block          VARCHAR(10)  NOT NULL,
    floor          INTEGER      NOT NULL DEFAULT 0,
    capacity       INTEGER      NOT NULL DEFAULT 2,
    occupied_count INTEGER      NOT NULL DEFAULT 0,
    room_type      VARCHAR(20)  NOT NULL DEFAULT 'double'
                   CHECK (room_type IN ('single','double','triple')),
    created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ── Students ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS students (
    student_id    SERIAL PRIMARY KEY,
    user_id       INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    room_id       INTEGER      REFERENCES rooms(room_id) ON DELETE SET NULL,
    name          VARCHAR(120) NOT NULL,
    roll_no       VARCHAR(40)  NOT NULL UNIQUE,
    course        VARCHAR(100),
    year          SMALLINT,
    contact       VARCHAR(20),
    email         VARCHAR(120),
    admitted_date DATE         DEFAULT CURRENT_DATE
);

-- ── Room Allocations (history) ────────────────────────────
CREATE TABLE IF NOT EXISTS room_allocations (
    id           SERIAL PRIMARY KEY,
    student_id   INTEGER NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    room_id      INTEGER NOT NULL REFERENCES rooms(room_id) ON DELETE CASCADE,
    status       VARCHAR(20) NOT NULL DEFAULT 'active'
                 CHECK (status IN ('active','vacated')),
    allocated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    vacated_date DATE
);

-- ── Complaints ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS complaints (
    complaint_id SERIAL PRIMARY KEY,
    student_id   INTEGER      NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    title        VARCHAR(200) NOT NULL,
    description  TEXT,
    category     VARCHAR(50)  NOT NULL DEFAULT 'General',
    status       VARCHAR(20)  NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending','in_progress','resolved')),
    warden_notes TEXT,
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_at  TIMESTAMP
);

-- ── Indexes ───────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_students_user_id  ON students(user_id);
CREATE INDEX IF NOT EXISTS idx_students_room_id  ON students(room_id);
CREATE INDEX IF NOT EXISTS idx_complaints_student ON complaints(student_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status  ON complaints(status);

-- ── Default admin account (password: Admin@123) ───────────
-- bcrypt hash of "Admin@123" — regenerate if needed.
INSERT INTO users (username, password, role)
VALUES (
    'admin',
    '$2b$12$Kix7AwBzBmPpHzc0cBxlAexV2mBmwnPL6e5FxY.uGHVgvj4N6Gj4C',
    'admin'
)
ON CONFLICT (username) DO NOTHING;
