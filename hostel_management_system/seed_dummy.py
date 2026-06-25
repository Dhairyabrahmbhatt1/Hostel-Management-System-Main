from app.database.db_connection import db
import random
from datetime import datetime, timedelta
import bcrypt

def seed():
    print("Starting data seed...")
    try:
        db.get_connection()
    except Exception as e:
        print("Could not connect:", e)
        return

    # Helper for hashing passwords
    def hash_pw(pw):
        return bcrypt.hashpw(pw.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

    default_pw = hash_pw("password")

    # Seed Admin & Warden
    db.execute_write("INSERT INTO users (username, password, role) VALUES ('admin_seed', %s, 'admin') ON CONFLICT DO NOTHING", (default_pw,))
    db.execute_write("INSERT INTO users (username, password, role) VALUES ('warden_seed', %s, 'warden') ON CONFLICT DO NOTHING", (default_pw,))

    warden = db.execute_one("SELECT id FROM users WHERE username='warden_seed'")
    admin = db.execute_one("SELECT id FROM users WHERE username='admin_seed'")

    # Seed Rooms
    print("Seeding rooms...")
    rooms = []
    for i in range(101, 110):
        db.execute_write(
            "INSERT INTO rooms (room_no, block, floor, capacity, occupied_count, room_type) VALUES (%s, %s, %s, %s, %s, %s) ON CONFLICT DO NOTHING",
            (f"A{i}", 'A', 1, 2, 0, 'double')
        )
    for i in range(201, 205):
        db.execute_write(
            "INSERT INTO rooms (room_no, block, floor, capacity, occupied_count, room_type) VALUES (%s, %s, %s, %s, %s, %s) ON CONFLICT DO NOTHING",
            (f"B{i}", 'B', 2, 1, 0, 'single')
        )
    
    room_recs = db.execute("SELECT room_id, room_no FROM rooms LIMIT 10")

    # Seed Students & Users
    print("Seeding students...")
    student_ids = []
    names = ["Alice Smith", "Bob Jones", "Charlie Brown", "Diana Prince", "Evan Wright", "Fiona Gallagher", "George Clark"]
    
    for idx, name in enumerate(names):
        username = f"student{idx}"
        db.execute_write("INSERT INTO users (username, password, role) VALUES (%s, %s, 'student') ON CONFLICT DO NOTHING", (username, default_pw))
        user = db.execute_one("SELECT id FROM users WHERE username=%s", (username,))
        
        room = random.choice(room_recs)
        
        # Insert student
        try:
            db.execute_write(
                "INSERT INTO students (user_id, room_id, name, roll_no, course, year, contact, email) VALUES (%s, %s, %s, %s, %s, %s, %s, %s) ON CONFLICT DO NOTHING",
                (user['id'], room['room_id'], name, f"CS202{idx}", "Computer Science", 2, f"555-010{idx}", f"{username}@example.com")
            )
        except Exception as e:
            print("Student insert duplicate skipped")

        student = db.execute_one("SELECT student_id FROM students WHERE user_id=%s", (user['id'],))
        if student:
            student_ids.append(student['student_id'])

    # Seed Complaints
    print("Seeding complaints...")
    categories = ['Electrical', 'Plumbing', 'Cleaning', 'Internet', 'General']
    titles = [
        "Fan making noise", "Tap is leaking", "Room not swept", "WiFi drops frequently", 
        "Window latch broken", "Need extra chair", "AC cooling weak"
    ]
    for s_id in student_ids:
        # pending complaint
        db.execute_write(
            "INSERT INTO complaints (student_id, title, description, category, status) VALUES (%s, %s, %s, %s, 'pending')",
            (s_id, random.choice(titles), "This is a detailed description of the dummy complaint.", random.choice(categories))
        )
        # resolved complaint
        db.execute_write(
            "INSERT INTO complaints (student_id, title, description, category, status, resolved_at) VALUES (%s, %s, %s, %s, 'resolved', CURRENT_TIMESTAMP)",
            (s_id, random.choice(titles), "Fixed already.", random.choice(categories))
        )

    # Seed Payments
    print("Seeding payments...")
    for s_id in student_ids:
        db.execute_write(
            "INSERT INTO payments (student_id, amount, status, date_paid) VALUES (%s, %s, 'paid', CURRENT_TIMESTAMP)",
            (s_id, random.choice([500.00, 1200.00, 2000.00]))
        )
        db.execute_write(
            "INSERT INTO payments (student_id, amount, status) VALUES (%s, %s, 'pending')",
            (s_id, random.choice([150.00, 300.00, 50.00]))
        )

    # Seed Leave Requests (from 003_extended_schema)
    print("Seeding leave_requests...")
    for s_id in student_ids:
        # Using from_date, to_date based on 003 schema
        db.execute_write(
            "INSERT INTO leave_requests (student_id, from_date, to_date, reason, status) VALUES (%s, CURRENT_DATE + INTERVAL '2 days', CURRENT_DATE + INTERVAL '5 days', %s, 'pending')",
            (s_id, "Family emergency leave")
        )
        db.execute_write(
            "INSERT INTO leave_requests (student_id, from_date, to_date, reason, status, reviewed_by) VALUES (%s, CURRENT_DATE - INTERVAL '10 days', CURRENT_DATE - INTERVAL '8 days', %s, 'approved', %s)",
            (s_id, "Going home for wedding", admin['id'])
        )

    # Seed inventory_assets (from 004)
    print("Seeding inventory_assets...")
    db.execute_write("INSERT INTO inventory_assets (name, category, total_quantity, maintenance_quantity) VALUES ('Router', 'Electrical', 50, 5) ON CONFLICT DO NOTHING")
    db.execute_write("INSERT INTO inventory_assets (name, category, total_quantity, maintenance_quantity) VALUES ('Water Purifier', 'Appliance', 10, 2) ON CONFLICT DO NOTHING")
    
    # Seed visitor_logs (from 004)
    print("Seeding visitor_logs...")
    for s_id in student_ids[:4]:
        # Checked out
        db.execute_write(
            "INSERT INTO visitor_logs (visitor_name, student_id, purpose, check_in_time, check_out_time) VALUES (%s, %s, %s, CURRENT_TIMESTAMP - INTERVAL '2 hours', CURRENT_TIMESTAMP - INTERVAL '1 hour')",
            (f"Relative {s_id}", s_id, "Meeting")
        )
        # Active
        db.execute_write(
            "INSERT INTO visitor_logs (visitor_name, student_id, purpose, check_in_time) VALUES (%s, %s, %s, CURRENT_TIMESTAMP - INTERVAL '30 minutes')",
            (f"Delivery driver", s_id, "Food Dropoff")
        )

    print("Data seed complete!")

if __name__ == "__main__":
    seed()
