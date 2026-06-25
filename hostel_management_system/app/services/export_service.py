"""
CSV export service for payments, students, and complaints.
Returns bytes that can be streamed as a file download.
"""
import csv
import io
import datetime
from app.database.db_connection import db


def _to_csv(rows: list, fieldnames: list) -> bytes:
    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=fieldnames, extrasaction='ignore')
    writer.writeheader()
    for row in rows:
        d = dict(row)
        # Stringify any non-serialisable types
        for k, v in d.items():
            if isinstance(v, (datetime.datetime, datetime.date)):
                d[k] = v.isoformat()
        writer.writerow(d)
    return buf.getvalue().encode('utf-8')


class ExportService:

    @staticmethod
    def payments_csv(from_date: str = None, to_date: str = None,
                     status: str = None) -> bytes:
        conditions = []
        params = []
        if from_date:
            conditions.append("p.created_at >= %s")
            params.append(from_date)
        if to_date:
            conditions.append("p.created_at <= %s")
            params.append(to_date + " 23:59:59")
        if status and status != 'all':
            conditions.append("p.status = %s")
            params.append(status)

        where = "WHERE " + " AND ".join(conditions) if conditions else ""
        rows = db.execute(
            f"""SELECT p.payment_id, s.name AS student_name, s.roll_no,
                       s.course AS department, p.purpose, p.total_amount,
                       p.paid_amount, p.remaining_amount, p.status,
                       p.date_paid, p.created_at
                FROM payments p
                JOIN students s ON p.student_id = s.student_id
                {where}
                ORDER BY p.created_at DESC""",
            tuple(params) if params else None
        )
        fields = ["payment_id", "student_name", "roll_no", "department",
                  "purpose", "total_amount", "paid_amount", "remaining_amount",
                  "status", "date_paid", "created_at"]
        return _to_csv(rows, fields)

    @staticmethod
    def students_csv() -> bytes:
        rows = db.execute(
            """SELECT s.student_id, s.name, s.roll_no, s.course, s.year,
                      s.contact, s.email, s.admitted_date,
                      r.room_no, r.block, r.floor, r.room_type,
                      u.username, u.is_active
               FROM students s
               JOIN users u ON s.user_id = u.id
               LEFT JOIN rooms r ON s.room_id = r.room_id
               ORDER BY s.name"""
        )
        fields = ["student_id", "name", "roll_no", "course", "year",
                  "contact", "email", "admitted_date",
                  "room_no", "block", "floor", "room_type",
                  "username", "is_active"]
        return _to_csv(rows, fields)

    @staticmethod
    def complaints_csv(from_date: str = None, to_date: str = None,
                       status: str = None) -> bytes:
        conditions = ["c.status != 'deleted'"]
        params = []
        if from_date:
            conditions.append("c.created_at >= %s")
            params.append(from_date)
        if to_date:
            conditions.append("c.created_at <= %s")
            params.append(to_date + " 23:59:59")
        if status and status != 'all':
            conditions.append("c.status = %s")
            params.append(status)

        where = "WHERE " + " AND ".join(conditions)
        rows = db.execute(
            f"""SELECT c.complaint_id, s.name AS student_name, s.roll_no,
                       c.title, c.category, c.priority, c.status,
                       c.warden_notes, c.created_at, c.resolved_at
                FROM complaints c
                JOIN students s ON c.student_id = s.student_id
                {where}
                ORDER BY c.created_at DESC""",
            tuple(params) if params else None
        )
        fields = ["complaint_id", "student_name", "roll_no", "title",
                  "category", "priority", "status", "warden_notes",
                  "created_at", "resolved_at"]
        return _to_csv(rows, fields)
