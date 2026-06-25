from app.database.db_connection import db

class LeaveModel:
    @staticmethod
    def get_all():
        return db.execute(
            """SELECT l.*, s.name as student_name, s.roll_no 
               FROM leave_requests l
               JOIN students s ON l.student_id = s.student_id
               ORDER BY l.created_at DESC"""
        )

    @staticmethod
    def get_by_student(student_id: int):
        return db.execute(
            "SELECT * FROM leave_requests WHERE student_id = %s ORDER BY created_at DESC",
            (student_id,)
        )

    @staticmethod
    def create(student_id: int, start_date: str, end_date: str, reason: str) -> int:
        row = db.execute_write(
            """INSERT INTO leave_requests (student_id, start_date, end_date, reason)
               VALUES (%s, %s, %s, %s) RETURNING request_id""",
            (student_id, start_date, end_date, reason)
        )
        return dict(row)["request_id"] if row else None

    @staticmethod
    def update_status(request_id: int, status: str, actioned_by: int):
        db.execute_write(
            """UPDATE leave_requests 
               SET status = %s, actioned_by = %s, actioned_at = CURRENT_TIMESTAMP
               WHERE request_id = %s""",
            (status, actioned_by, request_id)
        )
