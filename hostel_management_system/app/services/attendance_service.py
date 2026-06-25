import secrets
import hashlib
from datetime import date, datetime, timedelta, time

from app.models.attendance_model import AttendanceModel, AttendanceQRModel
from app.models.leave_model import LeaveModel
from app.database.db_connection import db

# Curfew / late threshold  –  10 PM
CURFEW_HOUR = 22


class AttendanceService:

    # ────────────────────────────────────────────────────────────────────────
    #  Helpers
    # ────────────────────────────────────────────────────────────────────────

    @staticmethod
    def _determine_status(check_in_time=None, has_approved_leave=False) -> str:
        """
        Core auto-logic:
          leave approved  → 'leave'
          no check-in     → 'absent'
          check-in ≥ 22:00 → 'late'
          else            → 'present'
        """
        if has_approved_leave:
            return 'leave'
        if check_in_time is None:
            return 'absent'
        t = check_in_time if isinstance(check_in_time, time) else check_in_time.time()
        if t.hour >= CURFEW_HOUR:
            return 'late'
        return 'present'

    @staticmethod
    def _has_approved_leave(student_id: int, target_date: date) -> bool:
        leaves = LeaveModel.get_by_student(student_id)
        for lv in leaves:
            if lv.get('status') == 'approved':
                start = lv.get('start_date')
                end   = lv.get('end_date')
                if start and end:
                    if isinstance(start, str):
                        start = datetime.strptime(start, '%Y-%m-%d').date()
                    if isinstance(end, str):
                        end = datetime.strptime(end, '%Y-%m-%d').date()
                    if start <= target_date <= end:
                        return True
        return False

    # ────────────────────────────────────────────────────────────────────────
    #  Mark / Bulk Mark
    # ────────────────────────────────────────────────────────────────────────

    @staticmethod
    def mark_single(student_id: int, target_date: date, status: str,
                    method: str = 'manual', check_in_time=None,
                    check_out_time=None, remarks: str = None, marked_by: int = None):
        """Mark attendance for a single student; prevents leave override."""
        if AttendanceService._has_approved_leave(student_id, target_date):
            status = 'leave'
        AttendanceModel.upsert(
            student_id, target_date, status, method,
            check_in_time, check_out_time, remarks, marked_by
        )
        # Push notification
        AttendanceService._notify(student_id, status)

    @staticmethod
    def mark_bulk(records: list, target_date: date, marked_by: int = None):
        """
        records = [{ student_id, status, method?, check_in_time?, remarks? }, ...]
        """
        for rec in records:
            sid    = rec['student_id']
            status = rec.get('status', 'absent')
            method = rec.get('method', 'manual')
            if AttendanceService._has_approved_leave(sid, target_date):
                status = 'leave'
            AttendanceModel.upsert(
                sid, target_date, status, method,
                rec.get('check_in_time'), rec.get('check_out_time'),
                rec.get('remarks'), marked_by
            )
            AttendanceService._notify(sid, status)

    @staticmethod
    def override(attendance_id: int, status: str,
                 remarks: str = None, marked_by: int = None):
        AttendanceModel.override(attendance_id, status, remarks, marked_by)

    # ────────────────────────────────────────────────────────────────────────
    #  Auto-mark today's absentees (call from a scheduler or endpoint)
    # ────────────────────────────────────────────────────────────────────────

    @staticmethod
    def auto_mark_absent(target_date: date = None):
        """
        For all students who have NO attendance record on target_date,
        insert status=absent.
        """
        target_date = target_date or date.today()
        rows = db.execute(
            """SELECT s.student_id FROM students s
               WHERE NOT EXISTS (
                   SELECT 1 FROM attendance a
                   WHERE a.student_id = s.student_id AND a.date = %s
               )""",
            (target_date,)
        )
        for row in rows:
            sid = row['student_id']
            has_leave = AttendanceService._has_approved_leave(sid, target_date)
            status = 'leave' if has_leave else 'absent'
            AttendanceModel.upsert(sid, target_date, status, 'manual')

    # ────────────────────────────────────────────────────────────────────────
    #  QR Attendance
    # ────────────────────────────────────────────────────────────────────────

    @staticmethod
    def generate_qr(created_by: int, validity_minutes: int = 5):
        raw    = secrets.token_urlsafe(32)
        token  = hashlib.sha256(raw.encode()).hexdigest()
        exp    = datetime.utcnow() + timedelta(minutes=validity_minutes)
        today  = date.today()
        AttendanceQRModel.create(token, exp, created_by, today)
        return {'token': token, 'expires_at': exp.isoformat(), 'date': today.isoformat()}

    @staticmethod
    def redeem_qr(token: str, student_id: int):
        qr = AttendanceQRModel.get_valid(token)
        if not qr:
            raise ValueError("QR code is invalid or expired")

        existing = AttendanceModel.get_one(student_id, qr['date'])
        if existing:
            raise ValueError("Attendance already recorded for today")

        now = datetime.utcnow()
        status = AttendanceService._determine_status(
            now,
            AttendanceService._has_approved_leave(student_id, qr['date'])
        )
        AttendanceModel.upsert(student_id, qr['date'], status, 'qr',
                               check_in_time=now)
        AttendanceQRModel.increment_use(token)
        AttendanceService._notify(student_id, status)
        return {'status': status, 'date': str(qr['date'])}

    # ────────────────────────────────────────────────────────────────────────
    #  Gate Entry  (called externally when gate system reports entry)
    # ────────────────────────────────────────────────────────────────────────

    @staticmethod
    def gate_entry(student_id: int, entry_time: datetime = None):
        entry_time = entry_time or datetime.utcnow()
        target_date = entry_time.date()
        has_leave = AttendanceService._has_approved_leave(student_id, target_date)
        status = AttendanceService._determine_status(entry_time, has_leave)
        AttendanceModel.upsert(student_id, target_date, status, 'gate',
                               check_in_time=entry_time)
        AttendanceService._notify(student_id, status)
        return {'status': status}

    # ────────────────────────────────────────────────────────────────────────
    #  Analytics
    # ────────────────────────────────────────────────────────────────────────

    @staticmethod
    def dashboard_summary(target_date: date = None):
        target_date = target_date or date.today()
        summary   = AttendanceModel.summary_for_date(target_date) or {}
        absentees = db.execute(
            """SELECT s.student_id, s.name, s.roll_no, r.block, r.room_no
               FROM attendance a
               JOIN students s ON a.student_id = s.student_id
               LEFT JOIN rooms r ON s.room_id = r.room_id
               WHERE a.date = %s AND a.status = 'absent'
               ORDER BY s.name""",
            (target_date,)
        )
        total_students = db.execute_one(
            "SELECT COUNT(*) AS cnt FROM students"
        ) or {}
        return {
            'date':           str(target_date),
            'total_students': total_students.get('cnt', 0),
            'present':        summary.get('present_count', 0),
            'absent':         summary.get('absent_count', 0),
            'late':           summary.get('late_count', 0),
            'leave':          summary.get('leave_count', 0),
            'absentees':      absentees,
        }

    @staticmethod
    def weekly_trend():
        return AttendanceModel.weekly_trend()

    @staticmethod
    def monthly_trend():
        return AttendanceModel.monthly_trend()

    @staticmethod
    def top_absentees(limit=10):
        return AttendanceModel.top_absentees(limit)

    @staticmethod
    def student_history(student_id: int):
        records = AttendanceModel.get_by_student(student_id)
        stats   = AttendanceModel.student_stats(student_id) or {}
        return {'stats': stats, 'records': records}

    # ────────────────────────────────────────────────────────────────────────
    #  Internal
    # ────────────────────────────────────────────────────────────────────────

    @staticmethod
    def _notify(student_id: int, status: str):
        messages = {
            'absent': 'You have been marked absent today.',
            'late':   'Late entry recorded for today.',
            'leave':  'Your attendance is marked as leave for today.',
            'present':'Your attendance has been marked as present.',
        }
        msg = messages.get(status)
        if not msg:
            return
        try:
            db.execute_write(
                """INSERT INTO notifications (user_id, title, message, type, is_read)
                   SELECT s.user_id, 'Attendance Update', %s, 'attendance', FALSE
                   FROM students s
                   WHERE s.student_id = %s""",
                (msg, student_id)
            )
        except Exception:
            pass  # notifications are best-effort
