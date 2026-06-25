-- ============================================================
--  HMS SaaS Upgrade — Migration 005
--  Safe to re-run (IF NOT EXISTS / DO NOTHING patterns)
-- ============================================================

-- ── 1. Extend complaints statuses ─────────────────────────
ALTER TABLE complaints DROP CONSTRAINT IF EXISTS complaints_status_check;
ALTER TABLE complaints ADD CONSTRAINT complaints_status_check 
    CHECK (status IN ('pending','in_progress','resolved','withdrawn','deleted'));

ALTER TABLE complaints ADD COLUMN IF NOT EXISTS priority VARCHAR(10) DEFAULT 'medium'
    CHECK (priority IN ('low','medium','high'));
ALTER TABLE complaints ADD COLUMN IF NOT EXISTS image_url VARCHAR(500);

-- ── 2. Enhance payments table ──────────────────────────────
ALTER TABLE payments ADD COLUMN IF NOT EXISTS total_amount NUMERIC(10,2) DEFAULT 0;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS paid_amount  NUMERIC(10,2) DEFAULT 0;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS remaining_amount NUMERIC(10,2) DEFAULT 0;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS purpose VARCHAR(100) DEFAULT 'Hostel Fee';

-- ── 3. Enhance inventory_assets ───────────────────────────
ALTER TABLE inventory_assets ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'available'
    CHECK (status IN ('available','in_use','under_repair','damaged'));
ALTER TABLE inventory_assets ADD COLUMN IF NOT EXISTS low_stock_threshold INTEGER DEFAULT 10;

-- ── 4. Ensure rooms has room_no column ────────────────────
ALTER TABLE rooms ADD COLUMN IF NOT EXISTS room_no VARCHAR(20);
UPDATE rooms SET room_no = block || '-' || floor || LPAD(room_id::TEXT, 2, '0')
    WHERE room_no IS NULL;

-- ── 5. Room Change Requests ───────────────────────────────
CREATE TABLE IF NOT EXISTS room_change_requests (
    request_id        SERIAL PRIMARY KEY,
    student_id        INTEGER NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    current_room_id   INTEGER REFERENCES rooms(room_id) ON DELETE SET NULL,
    requested_room_id INTEGER REFERENCES rooms(room_id) ON DELETE SET NULL,
    reason            TEXT NOT NULL,
    status            VARCHAR(20) DEFAULT 'pending'
                      CHECK (status IN ('pending','approved','rejected')),
    reviewed_by       INTEGER REFERENCES users(id) ON DELETE SET NULL,
    review_notes      TEXT,
    created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ── 6. Notifications ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
    notification_id SERIAL PRIMARY KEY,
    user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title           VARCHAR(200) NOT NULL,
    message         TEXT NOT NULL,
    type            VARCHAR(20) DEFAULT 'info'
                    CHECK (type IN ('info','success','warning','error')),
    is_read         BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ── 7. Daily Mess Menu (date-based, with image) ───────────
CREATE TABLE IF NOT EXISTS mess_daily_menu (
    menu_id    SERIAL PRIMARY KEY,
    date       DATE NOT NULL,
    breakfast  TEXT,
    lunch      TEXT,
    dinner     TEXT,
    image_url  VARCHAR(500),
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(date)
);

-- ── 8. Mess Off (student opt-out by date) ─────────────────
CREATE TABLE IF NOT EXISTS mess_off (
    mess_off_id SERIAL PRIMARY KEY,
    student_id  INTEGER NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    date        DATE NOT NULL,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(student_id, date)
);

-- ── 9. Indexes ────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_notifications_user     ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created  ON notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_room_change_student    ON room_change_requests(student_id);
CREATE INDEX IF NOT EXISTS idx_room_change_status     ON room_change_requests(status);
CREATE INDEX IF NOT EXISTS idx_mess_off_student_date  ON mess_off(student_id, date);
CREATE INDEX IF NOT EXISTS idx_mess_daily_date        ON mess_daily_menu(date);
CREATE INDEX IF NOT EXISTS idx_complaints_priority    ON complaints(priority);
