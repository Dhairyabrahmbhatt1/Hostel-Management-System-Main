import random
from datetime import datetime, timedelta
import bcrypt
from app.database.db_connection import db
from psycopg2.errors import UniqueViolation

def seed_all():
    print("Fetching existing students and rooms...")
    students = db.execute("SELECT student_id, user_id, room_id FROM students")
    rooms = db.execute("SELECT room_id FROM rooms")
    
    if not students:
        print("No students found. Please run seed_50.py first.")
        return

    student_ids = [s['student_id'] for s in students]
    room_ids = [r['room_id'] for r in rooms]

    print(f"Found {len(student_ids)} students and {len(room_ids)} rooms. Starting data generation...")

    # 1. Visitor Logs
    print("Seeding Visitor Logs...")
    visitor_names = ["Anil Sharma", "Sunita Gupta", "Rajesh Kumar", "Meena Patel", "Karan Singh", "Priya Desai"]
    purposes = ["Parent Visit", "Local Guardian Visit", "Sibling Visit", "Package Delivery", "Maintenance", "Friend"]
    
    for _ in range(30):
        s_id = random.choice(student_ids)
        v_name = random.choice(visitor_names)
        purpose = random.choice(purposes)
        days_ago = random.randint(0, 14)
        check_in = datetime.now() - timedelta(days=days_ago, hours=random.randint(1, 10))
        check_out = check_in + timedelta(hours=random.randint(1, 4))
        
        db.execute_write(
            "INSERT INTO visitor_logs (visitor_name, student_id, purpose, check_in_time, check_out_time) VALUES (%s, %s, %s, %s, %s)",
            (v_name, s_id, purpose, check_in, check_out)
        )

    # 2. Room Change Requests
    print("Seeding Room Change Requests...")
    reasons = ["Need a quieter room", "Roommate conflict", "Want lower floor", "Current room AC issues", "Moving with a friend"]
    statuses = ["pending", "approved", "rejected"]
    
    for _ in range(15):
        s = random.choice(students)
        current_room = s['room_id']
        requested_room = random.choice([r for r in room_ids if r != current_room])
        reason = random.choice(reasons)
        status = random.choice(statuses)
        
        db.execute_write(
            "INSERT INTO room_change_requests (student_id, current_room_id, requested_room_id, reason, status) VALUES (%s, %s, %s, %s, %s)",
            (s['student_id'], current_room, requested_room, reason, status)
        )

    # 3. Mess Daily Menu (for the past 7 days and next 7 days)
    print("Seeding Mess Daily Menu...")
    breakfasts = ["Aloo Paratha, Curd, Tea", "Idli Sambar, Coffee", "Poha, Jalebi", "Bread Omelette, Juice", "Masala Dosa, Chutney"]
    lunches = ["Dal Makhani, Rice, Roti, Salad", "Rajma Chawal, Raita", "Veg Biryani, Salan", "Paneer Butter Masala, Naan", "Chole Bhature"]
    dinners = ["Mix Veg, Roti, Dal", "Chicken Curry / Paneer Curry, Rice", "Pasta, Garlic Bread", "Uttapam, Sambar", "Khichdi, Kadhi"]
    
    today = datetime.now().date()
    for i in range(-7, 8):
        menu_date = today + timedelta(days=i)
        try:
            db.execute_write(
                "INSERT INTO mess_daily_menu (date, breakfast, lunch, dinner) VALUES (%s, %s, %s, %s)",
                (menu_date, random.choice(breakfasts), random.choice(lunches), random.choice(dinners))
            )
        except Exception:
            pass # Ignore duplicate dates

    # 4. Attendance
    print("Seeding Attendance (Last 7 Days)...")
    statuses = ["present", "present", "present", "present", "absent", "late", "leave"]
    methods = ["manual", "qr", "gate"]
    
    for i in range(7):
        target_date = today - timedelta(days=i)
        present_count = 0
        absent_count = 0
        late_count = 0
        leave_count = 0

        for s_id in student_ids:
            status = random.choice(statuses)
            method = random.choice(methods)
            
            if status == "present": present_count += 1
            elif status == "absent": absent_count += 1
            elif status == "late": late_count += 1
            elif status == "leave": leave_count += 1

            try:
                db.execute_write(
                    "INSERT INTO attendance (student_id, date, status, method) VALUES (%s, %s, %s, %s)",
                    (s_id, target_date, status, method)
                )
            except Exception:
                pass # Ignore duplicate date/student combo
        
        # Upsert summary
        try:
            db.execute_write(
                """INSERT INTO attendance_summary (date, total_students, present_count, absent_count, late_count, leave_count) 
                   VALUES (%s, %s, %s, %s, %s, %s)
                   ON CONFLICT (date) DO UPDATE SET 
                   total_students = EXCLUDED.total_students, present_count = EXCLUDED.present_count,
                   absent_count = EXCLUDED.absent_count, late_count = EXCLUDED.late_count, leave_count = EXCLUDED.leave_count""",
                (target_date, len(student_ids), present_count, absent_count, late_count, leave_count)
            )
        except Exception as e:
            print("Error summary:", e)

    print("Data successfully seeded for all advanced modules!")

if __name__ == "__main__":
    seed_all()
