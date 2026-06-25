from app.database.db_connection import db
from datetime import date as date_type


class AttendanceModel:

    @staticmethod
    def get_all(filter_date=None, status=None, limit=200, offset=0):
        conditions = []
        params = []
        if filter_date:
            conditions.append("a.date = %s")
            params.append(filter_date)
        if status:
            conditions.append("a.status = %s")
            params.append(status)
        where = ("WHERE " + " AND ".join(conditions)) if conditions else ""
        params += [limit, offset]
        return db.execute(
            f"""SELECT a.*, s.name AS student_name, s.roll_no,
                       r.block, r.room_no
                FROM attendance a
                JOIN students s ON a.student_id = s.student_id
                LEFT JOIN rooms r ON s.room_id = r.room_id
                {where}
                ORDER BY a.date DESC, s.name
                LIMIT %s OFFSET %s""",
            params
        )

    @staticmethod
    def get_by_student(student_id: int):
        return db.execute(
            """SELECT attendance_id AS id, * FROM attendance
               WHERE student_id = %s
               ORDER BY date DESC""",
            (student_id,)
        )

    @staticmethod
    def get_for_date(target_date):
        return db.execute(
            """SELECT a.*, s.name AS student_name, s.roll_no,
                      r.block, r.room_no
               FROM attendance a
               JOIN students s ON a.student_id = s.student_id
               LEFT JOIN rooms r ON s.room_id = r.room_id
               WHERE a.date = %s
               ORDER BY s.name""",
            (target_date,)
        )

    @staticmethod
    def get_one(student_id: int, target_date):
        return db.execute_one(
            """SELECT attendance_id AS id, * FROM attendance
               WHERE student_id=%s AND date=%s""",
            (student_id, target_date)
        )

    @staticmethod
    def upsert(student_id: int, target_date, status: str, method: str,
               check_in_time=None, check_out_time=None, remarks=None, marked_by=None):
        return db.execute_write(
            """INSERT INTO attendance
                   (student_id, date, status, method, check_in_time, check_out_time, remarks, marked_by, updated_at)
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s, CURRENT_TIMESTAMP)
               ON CONFLICT (student_id, date)
               DO UPDATE SET
                   status         = EXCLUDED.status,
                   method         = EXCLUDED.method,
                   check_in_time  = COALESCE(EXCLUDED.check_in_time,  attendance.check_in_time),
                   check_out_time = COALESCE(EXCLUDED.check_out_time, attendance.check_out_time),
                   remarks        = COALESCE(EXCLUDED.remarks,         attendance.remarks),
                   marked_by      = EXCLUDED.marked_by,
                   updated_at     = CURRENT_TIMESTAMP
               RETURNING attendance_id AS id""",
            (student_id, target_date, status, method, check_in_time, check_out_time, remarks, marked_by)
        )

    @staticmethod
    def override(attendance_id: int, status: str, remarks=None, marked_by=None):
        db.execute_write(
            """UPDATE attendance
               SET status=%s, remarks=%s, marked_by=%s, updated_at=CURRENT_TIMESTAMP
               WHERE attendance_id=%s""",
            (status, remarks, marked_by, attendance_id)
        )

    @staticmethod
    def summary_for_date(target_date):
        return db.execute_one(
            """SELECT
                   COUNT(*) FILTER (WHERE status='present') AS present_count,
                   COUNT(*) FILTER (WHERE status='absent')  AS absent_count,
                   COUNT(*) FILTER (WHERE status='late')    AS late_count,
                   COUNT(*) FILTER (WHERE status='leave')   AS leave_count,
                   COUNT(*) AS total_records
               FROM attendance
               WHERE date = %s""",
            (target_date,)
        )

    @staticmethod
    def weekly_trend():
        return db.execute(
            """SELECT date,
                   COUNT(*) FILTER (WHERE status='present') AS present_count,
                   COUNT(*) FILTER (WHERE status='absent')  AS absent_count,
                   COUNT(*) FILTER (WHERE status='late')    AS late_count
               FROM attendance
               WHERE date >= CURRENT_DATE - INTERVAL '7 days'
               GROUP BY date ORDER BY date"""
        )

    @staticmethod
    def monthly_trend():
        return db.execute(
            """SELECT date,
                   COUNT(*) FILTER (WHERE status='present') AS present_count,
                   COUNT(*) FILTER (WHERE status='absent')  AS absent_count,
                   COUNT(*) FILTER (WHERE status='late')    AS late_count
               FROM attendance
               WHERE date >= CURRENT_DATE - INTERVAL '30 days'
               GROUP BY date ORDER BY date"""
        )

    @staticmethod
    def top_absentees(limit=10):
        return db.execute(
            """SELECT s.student_id, s.name, s.roll_no,
                   COUNT(*) FILTER (WHERE a.status='absent') AS absent_days,
                   COUNT(*) AS total_days
               FROM students s
               LEFT JOIN attendance a ON a.student_id = s.student_id
               GROUP BY s.student_id, s.name, s.roll_no
               ORDER BY absent_days DESC
               LIMIT %s""",
            (limit,)
        )

    @staticmethod
    def student_stats(student_id: int):
        return db.execute_one(
            """SELECT
                   COUNT(*) FILTER (WHERE status='present') AS present_count,
                   COUNT(*) FILTER (WHERE status='absent')  AS absent_count,
                   COUNT(*) FILTER (WHERE status='late')    AS late_count,
                   COUNT(*) FILTER (WHERE status='leave')   AS leave_count,
                   COUNT(*) AS total_days,
                   ROUND(
                       100.0 * COUNT(*) FILTER (WHERE status IN ('present','late','leave'))
                       / NULLIF(COUNT(*), 0), 2
                   ) AS attendance_pct
               FROM attendance
               WHERE student_id = %s""",
            (student_id,)
        )

    @staticmethod
    def get_all_students_for_date(target_date):
        """Returns all active students with their attendance for the given date (null if absent)."""
        return db.execute(
            """SELECT s.student_id, s.name, s.roll_no, s.course,
                      r.block, r.room_no,
                      a.attendance_id AS attendance_id, a.status, a.method, a.check_in_time,
                      a.check_out_time, a.remarks
               FROM students s
               LEFT JOIN rooms r ON s.room_id = r.room_id
               LEFT JOIN attendance a ON a.student_id = s.student_id AND a.date = %s
               ORDER BY s.name""",
            (target_date,)
        )


class AttendanceQRModel:

    @staticmethod
    def create(token: str, expires_at, created_by: int, target_date):
        return db.execute_write(
            """INSERT INTO attendance_qr_tokens (token, expires_at, created_by, date)
               VALUES (%s, %s, %s, %s) RETURNING id""",
            (token, expires_at, created_by, target_date)
        )

    @staticmethod
    def get_valid(token: str):
        return db.execute_one(
            """SELECT * FROM attendance_qr_tokens
               WHERE token=%s AND is_active=TRUE AND expires_at > NOW()""",
            (token,)
        )

    @staticmethod
    def increment_use(token: str):
        db.execute_write(
            "UPDATE attendance_qr_tokens SET used_count=used_count+1 WHERE token=%s",
            (token,)
        )

    @staticmethod
    def deactivate(token: str):
        db.execute_write(
            "UPDATE attendance_qr_tokens SET is_active=FALSE WHERE token=%s",
            (token,)
        )
