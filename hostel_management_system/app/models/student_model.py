from app.database.db_connection import db


class StudentModel:

    @staticmethod
    def find_by_user_id(user_id: int):
        return db.execute_one(
            """SELECT s.student_id AS id, s.user_id, s.name, s.roll_no,
                      s.course AS department, s.year, s.contact AS phone,
                      s.email, s.admitted_date, s.room_id,
                      r.room_no, r.block, r.floor, r.room_type
               FROM students s
               LEFT JOIN rooms r ON s.room_id = r.room_id
               WHERE s.user_id = %s""",
            (user_id,)
        )

    @staticmethod
    def find_by_id(student_id: int):
        return db.execute_one(
            """SELECT s.student_id AS id, s.user_id, s.name, s.roll_no,
                      s.course AS department, s.year, s.contact AS phone,
                      s.email, s.admitted_date, s.room_id,
                      r.room_no, r.block, r.floor, r.room_type
               FROM students s
               LEFT JOIN rooms r ON s.room_id = r.room_id
               WHERE s.student_id = %s""",
            (student_id,)
        )

    @staticmethod
    def get_all():
        return db.execute(
            """SELECT s.student_id AS id, s.name, s.roll_no,
                      s.course AS department, s.year,
                      s.contact AS phone, s.email, s.admitted_date,
                      s.room_id,
                      r.room_no, r.block, r.floor, r.room_type,
                      u.username, u.is_active
               FROM students s
               JOIN users u ON s.user_id = u.id
               LEFT JOIN rooms r ON s.room_id = r.room_id
               ORDER BY s.name"""
        )

    @staticmethod
    def create(user_id: int, name: str, roll_no: str, course: str,
               year: int, contact: str, email: str) -> int:
        row = db.execute_write(
            """INSERT INTO students (user_id, name, roll_no, course, year, contact, email)
               VALUES (%s, %s, %s, %s, %s, %s, %s) RETURNING student_id""",
            (user_id, name, roll_no, course, year, contact, email)
        )
        return dict(row)["student_id"] if row else None

    @staticmethod
    def assign_room(student_id: int, room_id: int):
        db.execute_write(
            "UPDATE students SET room_id = %s WHERE student_id = %s",
            (room_id, student_id)
        )
        db.execute_write(
            """INSERT INTO room_allocations (student_id, room_id)
               VALUES (%s, %s)""",
            (student_id, room_id)
        )
        db.execute_write(
            "UPDATE rooms SET occupied_count = occupied_count + 1 WHERE room_id = %s",
            (room_id,)
        )

    @staticmethod
    def vacate_room(student_id: int):
        student = StudentModel.find_by_id(student_id)
        if student and student["room_id"]:
            db.execute_write(
                "UPDATE rooms SET occupied_count = GREATEST(occupied_count - 1, 0) WHERE room_id = %s",
                (student["room_id"],)
            )
            db.execute_write(
                """UPDATE room_allocations SET status='vacated', vacated_date=CURRENT_DATE
                   WHERE student_id=%s AND status='active'""",
                (student_id,)
            )
            db.execute_write(
                "UPDATE students SET room_id = NULL WHERE student_id = %s",
                (student_id,)
            )

    @staticmethod
    def update(student_id: int, **kwargs):
        """Update any subset of student columns."""
        ALLOWED = {"name", "course", "year", "contact", "email"}
        pairs = {k: v for k, v in kwargs.items() if k in ALLOWED}
        if not pairs:
            return
        cols   = ", ".join(f"{k} = %s" for k in pairs)
        values = list(pairs.values()) + [student_id]
        db.execute_write(
            f"UPDATE students SET {cols} WHERE student_id = %s",
            tuple(values)
        )

    @staticmethod
    def delete(student_id: int):
        db.execute_write("DELETE FROM students WHERE student_id = %s", (student_id,))
