-- ============================================================
--  Hostel Management System — PostgreSQL Schema
--  Run this file once to initialize the database.
-- ============================================================

-- 1. USERS  (authentication & role)
CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    username      VARCHAR(50)  UNIQUE NOT NULL,
    password      VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL
);

-- 2. ROOMS
CREATE TABLE IF NOT EXISTS rooms (
    room_id      SERIAL PRIMARY KEY,
    block        VARCHAR(10)  NOT NULL,
    floor        INTEGER      NOT NULL,
    capacity     INTEGER      NOT NULL DEFAULT 2,
    occupied_count INTEGER    DEFAULT 0,
    room_type    VARCHAR(20)  DEFAULT 'double'
                 CHECK (room_type IN ('single', 'double', 'triple')),
    is_available BOOLEAN      DEFAULT TRUE
);

-- 3. STUDENTS
CREATE TABLE IF NOT EXISTS students (
    student_id    SERIAL PRIMARY KEY,
    user_id       INTEGER UNIQUE REFERENCES users(id)  ON DELETE CASCADE,
    name          VARCHAR(100) NOT NULL,
    roll_no       VARCHAR(20)  UNIQUE NOT NULL,
    course        VARCHAR(100),
    year          INTEGER      CHECK (year BETWEEN 1 AND 5),
    contact       VARCHAR(15),
    email         VARCHAR(100),
    room_id       INTEGER      REFERENCES rooms(room_id) ON DELETE SET NULL,
    admitted_date DATE         DEFAULT CURRENT_DATE
);

-- 4. WARDENS
CREATE TABLE IF NOT EXISTS wardens (
    id             SERIAL PRIMARY KEY,
    user_id        INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    name           VARCHAR(100) NOT NULL,
    contact        VARCHAR(15),
    email          VARCHAR(100),
    assigned_block VARCHAR(10)
);

-- 5. COMPLAINTS
CREATE TABLE IF NOT EXISTS complaints (
    complaint_id SERIAL PRIMARY KEY,
    student_id   INTEGER      REFERENCES students(student_id) ON DELETE CASCADE,
    title        VARCHAR(200) NOT NULL,
    description  TEXT,
    category     VARCHAR(50)  DEFAULT 'general',
    status       VARCHAR(20)  DEFAULT 'pending'
                 CHECK (status IN ('pending', 'in_progress', 'resolved')),
    created_at   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    resolved_at  TIMESTAMP,
    warden_notes TEXT
);

-- 6. PAYMENTS
CREATE TABLE IF NOT EXISTS payments (
    payment_id   SERIAL PRIMARY KEY,
    student_id   INTEGER REFERENCES students(student_id) ON DELETE CASCADE,
    amount       NUMERIC(10, 2) NOT NULL,
    status       VARCHAR(20) DEFAULT 'unpaid' 
                 CHECK (status IN ('paid', 'unpaid', 'pending')),
    date_paid    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. ROOM ALLOCATION HISTORY
CREATE TABLE IF NOT EXISTS room_allocations (
    id             SERIAL PRIMARY KEY,
    student_id     INTEGER REFERENCES students(student_id) ON DELETE CASCADE,
    room_id        INTEGER REFERENCES rooms(room_id)    ON DELETE CASCADE,
    allocated_date DATE    DEFAULT CURRENT_DATE,
    vacated_date   DATE,
    status         VARCHAR(20) DEFAULT 'active'
                   CHECK (status IN ('active', 'vacated'))
);

-- ── Indexes ──────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_students_room   ON students(room_id);
CREATE INDEX IF NOT EXISTS idx_complaints_student ON complaints(student_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status  ON complaints(status);

-- ── Trigger: auto-update complaints.updated_at ────────────────────────────────
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS complaints_updated_at ON complaints;
CREATE TRIGGER complaints_updated_at
    BEFORE UPDATE ON complaints
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

-- ── Seed Data ────────────────────────────────────────────────────────────────
-- Default admin
INSERT INTO users (username, password, role)
VALUES (
    'admin',
    '$2b$12$hJovhOwj4jFsqz171hMNdu.XpeIttU90MD8CQd7.Z2shE7noeqeXO',
    'admin'
)
ON CONFLICT (username) DO NOTHING;

-- Sample rooms (Block A & B)
INSERT INTO rooms (block, floor, capacity, room_type) VALUES
    ('A', 1, 2, 'double'),
    ('A', 1, 2, 'double'),
    ('A', 2, 1, 'single'),
    ('A', 2, 3, 'triple'),
    ('B', 1, 2, 'double'),
    ('B', 1, 2, 'double'),
    ('B', 2, 1, 'single'),
    ('B', 2, 2, 'double');
