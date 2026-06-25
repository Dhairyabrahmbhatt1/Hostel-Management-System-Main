from app.database.db_connection import db

class VisitorModel:
    @staticmethod
    def get_all():
        return db.execute(
            """SELECT v.*, s.name as student_name 
               FROM visitor_logs v
               LEFT JOIN students s ON v.student_id = s.student_id
               ORDER BY v.check_in_time DESC"""
        )

    @staticmethod
    def create(visitor_name: str, purpose: str, student_id: int = None) -> int:
        row = db.execute_write(
            """INSERT INTO visitor_logs (visitor_name, purpose, student_id)
               VALUES (%s, %s, %s) RETURNING visitor_id""",
            (visitor_name, purpose, student_id)
        )
        return dict(row)["visitor_id"] if row else None

    @staticmethod
    def check_out(visitor_id: int):
        db.execute_write(
            "UPDATE visitor_logs SET check_out_time = CURRENT_TIMESTAMP WHERE visitor_id = %s",
            (visitor_id,)
        )
