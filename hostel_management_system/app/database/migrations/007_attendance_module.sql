-- ============================================================
-- 007_attendance_module.sql  –  Smart Attendance Module
-- ============================================================

CREATE TABLE IF NOT EXISTS attendance (
    id              SERIAL PRIMARY KEY,
    student_id      INT NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    date            DATE NOT NULL,
    check_in_time   TIMESTAMP,
    check_out_time  TIMESTAMP,
    status          VARCHAR(20) NOT NULL DEFAULT 'absent'
                        CHECK (status IN ('present','absent','late','leave')),
    method          VARCHAR(20) NOT NULL DEFAULT 'manual'
                        CHECK (method IN ('manual','qr','gate')),
    remarks         TEXT,
    marked_by       INT REFERENCES users(id),
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (student_id, date)
);

CREATE TABLE IF NOT EXISTS attendance_summary (
    id              SERIAL PRIMARY KEY,
    date            DATE NOT NULL UNIQUE,
    total_students  INT NOT NULL DEFAULT 0,
    present_count   INT NOT NULL DEFAULT 0,
    absent_count    INT NOT NULL DEFAULT 0,
    late_count      INT NOT NULL DEFAULT 0,
    leave_count     INT NOT NULL DEFAULT 0,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS attendance_qr_tokens (
    id          SERIAL PRIMARY KEY,
    token       VARCHAR(128) NOT NULL UNIQUE,
    date        DATE NOT NULL DEFAULT CURRENT_DATE,
    expires_at  TIMESTAMP NOT NULL,
    created_by  INT REFERENCES users(id),
    used_count  INT NOT NULL DEFAULT 0,
    is_active   BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_attendance_student_date  ON attendance(student_id, date);
CREATE INDEX IF NOT EXISTS idx_attendance_date          ON attendance(date);
CREATE INDEX IF NOT EXISTS idx_attendance_status        ON attendance(status);
CREATE INDEX IF NOT EXISTS idx_qr_tokens_token          ON attendance_qr_tokens(token);
