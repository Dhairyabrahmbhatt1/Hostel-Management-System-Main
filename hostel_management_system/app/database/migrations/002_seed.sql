-- ============================================================
--  Hostel Management System — Seed Data
--  Run AFTER 001_init.sql has been executed.
--  Uses bcrypt hashes (rounds=12) for passwords.
--
--  Credentials:
--    admin   / Admin@123
--    warden1 / Warden@123
--    student1/ Student@123
-- ============================================================

-- ── Users ────────────────────────────────────────────────────────────────────
INSERT INTO users (username, password, role) VALUES
    ('admin',    '$2b$12$hJovhOwj4jFsqz171hMNdu.XpeIttU90MD8CQd7.Z2shE7noeqeXO', 'admin'),
    ('warden1',  '$2b$12$2kjkPfy795IcbdtbxFb11ewjFPRcck4Kv6CN3zqhQzWOLcweoEG/6', 'warden'),
    ('student1', '$2b$12$gjJsBjsTSGHO05xMWWKNOujoYpfzywIjyuwycMpJBVb.bw9LSmoyy', 'student'),
    ('caretaker1', '$2b$12$a7u3hW3KflV.c9H2jBJfjuc0neKlLbj0gHnESrOv5IobCxswW2Yaq', 'caretaker')
ON CONFLICT (username) DO NOTHING;

-- ── Rooms ─────────────────────────────────────────────────────────────────────
-- rooms(block, floor, capacity, room_type)
-- (Handled in 001_init.sql but added here if needed)

-- ── Students ──────────────────────────────────────────────────────────────────
-- students(user_id, name, roll_no, course, year, contact, email)
-- Link student1 user (id=3) to a student profile
INSERT INTO students (user_id, name, roll_no, course, year, contact, email, room_id)
SELECT
    u.id,
    'Rudra Monpara',
    'CS2021001',
    'Computer Science',
    3,
    '9876543210',
    'rudra@student.edu',
    1
FROM users u
WHERE u.username = 'student1'
ON CONFLICT (user_id) DO NOTHING;

-- Update room occupancy counter for room_id 1
UPDATE rooms SET occupied_count = 1 WHERE room_id = 1 AND occupied_count = 0;

-- ── Wardens ───────────────────────────────────────────────────────────────────
-- wardens(user_id, name, contact, email, assigned_block)
INSERT INTO wardens (user_id, name, contact, email, assigned_block)
SELECT
    u.id,
    'Dr. Amit Shah',
    '9123456780',
    'warden@hostel.edu',
    'A'
FROM users u
WHERE u.username = 'warden1'
ON CONFLICT (user_id) DO NOTHING;

-- ── Complaints ────────────────────────────────────────────────────────────────
-- complaints(student_id, title, description, category, status)
INSERT INTO complaints (student_id, title, description, category, status)
SELECT
    s.student_id,
    'Fan not working',
    'The ceiling fan in room makes noise and is not working properly.',
    'Maintenance',
    'pending'
FROM students s WHERE s.roll_no = 'CS2021001'
ON CONFLICT DO NOTHING;

INSERT INTO complaints (student_id, title, description, category, status)
SELECT
    s.student_id,
    'Water leakage',
    'There is water leakage near the bathroom door.',
    'Maintenance',
    'resolved'
FROM students s WHERE s.roll_no = 'CS2021001'
ON CONFLICT DO NOTHING;