from app.database.db_connection import db
import random
from datetime import datetime
import bcrypt

def seed_50():
    def hash_pw(pw):
        return bcrypt.hashpw(pw.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

    default_pw = hash_pw("password")

    room_recs = db.execute("SELECT room_id, room_no FROM rooms LIMIT 10")
    if not room_recs:
        print("No rooms found, running original seed first to get rooms...")
        import seed_dummy
        seed_dummy.seed()
        room_recs = db.execute("SELECT room_id, room_no FROM rooms")

    first_names = ["John", "Michael", "David", "James", "Robert", "William", "Joseph", "Charles", "Thomas", "Daniel",
                   "Mary", "Patricia", "Jennifer", "Linda", "Elizabeth", "Barbara", "Susan", "Jessica", "Sarah", "Karen",
                   "Rahul", "Ravi", "Amit", "Pooja", "Priya", "Sneha", "Karan", "Vikram", "Anjali", "Kavita", "Carlos", "Luis",
                   "Sofia", "Emma", "Olivia", "Ava", "Isabella", "Mia", "Amelia", "Harper", "Evelyn", "Abigail", "Emily"]
    last_names = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez",
                  "Kumar", "Singh", "Sharma", "Patel", "Gupta", "Desai", "Rao", "Jain", "Mehta", "Bose", "Lopez", "Gonzalez",
                  "Perez", "Taylor", "Anderson", "Thomas", "Jackson", "White", "Harris", "Martin", "Thompson", "Wood", "Hall"]

    print("Generating 50 random students...")
    student_ids = []
    curr = db.execute_one("SELECT COUNT(*) as c FROM students")
    offset = curr['c'] + 100

    for i in range(50):
        name = f"{random.choice(first_names)} {random.choice(last_names)}"
        username = f"std_demo_{offset+i}"
        db.execute_write("INSERT INTO users (username, password, role) VALUES (%s, %s, 'student') ON CONFLICT DO NOTHING", (username, default_pw))
        user = db.execute_one("SELECT id FROM users WHERE username=%s", (username,))
        if not user:
            continue
        
        room = random.choice(room_recs)
        try:
            db.execute_write(
                "INSERT INTO students (user_id, room_id, name, roll_no, course, year, contact, email) VALUES (%s, %s, %s, %s, %s, %s, %s, %s) ON CONFLICT DO NOTHING",
                (user['id'], room['room_id'], name, f"ROLL{offset+i}", random.choice(["BTech", "MTech", "BSc", "MSc", "MBA"]), random.randint(1,4), f"987654{random.randint(1000,9999)}", f"{username}@example.com")
            )
        except Exception as e:
            print("Dup:", e)

        student = db.execute_one("SELECT student_id FROM students WHERE user_id=%s", (user['id'],))
        if student:
            student_ids.append(student['student_id'])

    print(f"Inserted {len(student_ids)} students. Generating related data (complaints, payments, leaves)...")

    categories = ['Electrical', 'Plumbing', 'Cleaning', 'Internet', 'General']
    titles = ["Fan making noise", "Tap is leaking", "Room not swept", "WiFi drops frequently", "Window latch broken", "Need extra chair", "AC cooling weak"]
    
    for s_id in student_ids:
        # 1. Complaints
        for _ in range(random.randint(1, 4)):
            status = random.choice(['pending', 'in_progress', 'resolved'])
            title = random.choice(titles)
            cat = random.choice(categories)
            if status == 'resolved':
                db.execute_write(
                    "INSERT INTO complaints (student_id, title, description, category, status, resolved_at) VALUES (%s, %s, %s, %s, %s, CURRENT_TIMESTAMP)",
                    (s_id, title, "Fixed", cat, status)
                )
            else:
                db.execute_write(
                    "INSERT INTO complaints (student_id, title, description, category, status) VALUES (%s, %s, %s, %s, %s)",
                    (s_id, title, "Issue reported", cat, status)
                )

        # 2. Payments (using updated schema with total_amount and remaining_amount)
        for _ in range(random.randint(2, 5)):
            status = random.choice(['paid', 'pending', 'unpaid'])
            amt = float(random.choice([2500, 5000, 7500, 10000]))
            if status == 'paid':
                db.execute_write(
                    "INSERT INTO payments (student_id, amount, total_amount, paid_amount, remaining_amount, status, date_paid) VALUES (%s, %s, %s, %s, %s, %s, CURRENT_TIMESTAMP)",
                    (s_id, amt, amt, amt, 0, status)
                )
            else:
                db.execute_write(
                    "INSERT INTO payments (student_id, amount, total_amount, paid_amount, remaining_amount, status) VALUES (%s, %s, %s, %s, %s, %s)",
                    (s_id, amt, amt, 0, amt, status)
                )

        # 3. Leave Requests using from_date, to_date schema
        for _ in range(random.randint(0, 2)):
            status = random.choice(['pending', 'approved', 'rejected'])
            db.execute_write(
                "INSERT INTO leave_requests (student_id, from_date, to_date, reason, status) VALUES (%s, CURRENT_DATE + INTERVAL '2 days', CURRENT_DATE + INTERVAL '10 days', 'Personal Leave', %s)",
                (s_id, status)
            )

    print("Complete! 50 students and dummy data successfully seeded.")

if __name__ == "__main__":
    seed_50()
