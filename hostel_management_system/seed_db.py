import sys
import os

# Ensure app is in path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database.db_connection import db
from app.utils.auth_utils import hash_password

def clear_db():
    print("Clearing database...")
    db.execute_write("TRUNCATE TABLE complaints, room_allocations, students, rooms, users RESTART IDENTITY CASCADE;")
    print("Database cleared.")

def seed():
    clear_db()

    print("Hashing passwords...")
    admin_pw = hash_password('admin123')
    warden_pw = hash_password('warden123')
    student_pw = hash_password('student123')

    print("Inserting users...")
    # Admin
    admin_id = db.execute_write(
        "INSERT INTO users (username, password, role) VALUES (%s, %s, %s) RETURNING id",
        ('admin', admin_pw, 'admin')
    )
    admin_id = admin_id['id'] if admin_id else 1

    # Wardens
    w1_id = db.execute_write(
        "INSERT INTO users (username, password, role) VALUES (%s, %s, %s) RETURNING id",
        ('warden1', warden_pw, 'warden')
    )['id']

    w2_id = db.execute_write(
        "INSERT INTO users (username, password, role) VALUES (%s, %s, %s) RETURNING id",
        ('warden2', warden_pw, 'warden')
    )['id']

    # Students
    s1_id = db.execute_write(
        "INSERT INTO users (username, password, role) VALUES (%s, %s, %s) RETURNING id",
        ('student1', student_pw, 'student')
    )['id']

    s2_id = db.execute_write(
        "INSERT INTO users (username, password, role) VALUES (%s, %s, %s) RETURNING id",
        ('student2', student_pw, 'student')
    )['id']

    s3_id = db.execute_write(
        "INSERT INTO users (username, password, role) VALUES (%s, %s, %s) RETURNING id",
        ('student3', student_pw, 'student')
    )['id']

    s4_id = db.execute_write(
        "INSERT INTO users (username, password, role) VALUES (%s, %s, %s) RETURNING id",
        ('student4', student_pw, 'student')
    )['id']

    # Caretaker (Optional Role, adding as warden or admin here, basically just a test user as requested)
    ct_id = db.execute_write(
        "INSERT INTO users (username, password, role) VALUES (%s, %s, %s) RETURNING id",
        ('caretaker1', hash_password('caretaker123'), 'warden') # Or custom role if it was added
    )

    print("Inserting rooms...")
    # Room Data
    # 101 (Single, capacity 1)
    # 102 (Double, capacity 2)
    # 103 (Triple, capacity 3)
    # 104 (Double, capacity 2)
    rooms = [
        ('101', 'A', 1, 1, 'single'),
        ('102', 'A', 1, 2, 'double'),
        ('103', 'A', 1, 3, 'triple'),
        ('104', 'B', 1, 2, 'double')
    ]
    room_ids = {}
    for r in rooms:
        res = db.execute_write(
            "INSERT INTO rooms (room_no, block, floor, capacity, room_type) VALUES (%s, %s, %s, %s, %s) RETURNING room_id",
            r
        )
        room_ids[r[0]] = res['room_id']

    print("Inserting students...")
    # Students Data
    # Rudra (B.Tech, contact) -> Room 101
    # Amit (BBA, contact) -> Room 102
    # Neha (B.Tech, contact) -> Room 102
    # Priya (MBA, contact)
    
    # 1. Rudra -> Room 101
    st1 = db.execute_write(
        "INSERT INTO students (user_id, room_id, name, roll_no, course, year, contact, email) VALUES (%s, %s, %s, %s, %s, %s, %s, %s) RETURNING student_id",
        (s1_id, room_ids['101'], 'Rudra', 'CS2024001', 'B.Tech', 1, '9876543210', 'rudra@example.com')
    )['student_id']

    # 2. Amit -> Room 102
    st2 = db.execute_write(
        "INSERT INTO students (user_id, room_id, name, roll_no, course, year, contact, email) VALUES (%s, %s, %s, %s, %s, %s, %s, %s) RETURNING student_id",
        (s2_id, room_ids['102'], 'Amit', 'BB2024002', 'BBA', 1, '9876543211', 'amit@example.com')
    )['student_id']

    # 3. Neha -> Room 102
    st3 = db.execute_write(
        "INSERT INTO students (user_id, room_id, name, roll_no, course, year, contact, email) VALUES (%s, %s, %s, %s, %s, %s, %s, %s) RETURNING student_id",
        (s3_id, room_ids['102'], 'Neha', 'CS2024003', 'B.Tech', 1, '9876543212', 'neha@example.com')
    )['student_id']

    # 4. Priya -> (No Room)
    st4 = db.execute_write(
        "INSERT INTO students (user_id, room_id, name, roll_no, course, year, contact, email) VALUES (%s, %s, %s, %s, %s, %s, %s, %s) RETURNING student_id",
        (s4_id, None, 'Priya', 'MB2024004', 'MBA', 1, '9876543213', 'priya@example.com')
    )['student_id']

    print("Fixing Room occupancies...")
    db.execute_write("UPDATE rooms SET occupied_count = 1 WHERE room_no = '101'")
    db.execute_write("UPDATE rooms SET occupied_count = 2 WHERE room_no = '102'")
    
    print("Inserting Complaints...")
    # Complaints
    # - "Fan not working" → pending (Rudra)
    # - "Water issue" → in_progress (Amit)
    # - "Light problem" → resolved (Neha)
    
    db.execute_write(
        "INSERT INTO complaints (student_id, title, description, category, status) VALUES (%s, %s, %s, %s, %s)",
        (st1, 'Fan not working', 'The ceiling fan in my room is making loud noise and not spinning correctly.', 'Maintenance', 'pending')
    )

    db.execute_write(
        "INSERT INTO complaints (student_id, title, description, category, status) VALUES (%s, %s, %s, %s, %s)",
        (st2, 'Water issue', 'No hot water coming in the block A bathroom.', 'Plumbing', 'in_progress')
    )

    db.execute_write(
        "INSERT INTO complaints (student_id, title, description, category, status) VALUES (%s, %s, %s, %s, %s)",
        (st3, 'Light problem', 'The tube light is burnt out.', 'Electrical', 'resolved')
    )

    print("Seed complete! Data has been successfully set up.")

if __name__ == "__main__":
    seed()
