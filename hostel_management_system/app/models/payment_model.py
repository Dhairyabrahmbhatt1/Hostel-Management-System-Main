from app.database.db_connection import db
import datetime


class PaymentModel:

    @staticmethod
    def get_all():
        return db.execute(
            """SELECT p.payment_id, p.student_id, s.name as student_name, s.roll_no,
                      p.amount, p.total_amount, p.paid_amount, p.remaining_amount,
                      p.purpose, p.status, p.date_paid, p.created_at
               FROM payments p
               JOIN students s ON p.student_id = s.student_id
               ORDER BY p.created_at DESC"""
        )

    @staticmethod
    def get_by_student(student_id: int):
        return db.execute(
            """SELECT payment_id, student_id, amount, total_amount, paid_amount,
                      remaining_amount, purpose, status, date_paid, created_at
               FROM payments WHERE student_id = %s
               ORDER BY created_at DESC""",
            (student_id,)
        )

    @staticmethod
    def get_fee_summary(student_id: int):
        """Returns the latest fee summary row for a student."""
        row = db.execute_one(
            """SELECT
                 COALESCE(SUM(total_amount), 0)     AS total_fees,
                 COALESCE(SUM(paid_amount), 0)      AS total_paid,
                 COALESCE(SUM(remaining_amount), 0) AS total_remaining
               FROM payments
               WHERE student_id = %s""",
            (student_id,)
        )
        if row:
            d = dict(row)
            total = float(d.get("total_fees") or 0)
            paid  = float(d.get("total_paid") or 0)
            remaining = float(d.get("total_remaining") or 0)
            pct = round((paid / total * 100), 1) if total > 0 else 0
            return {
                "total_fees": total,
                "total_paid": paid,
                "total_remaining": remaining,
                "paid_pct": pct,
            }
        return {"total_fees": 0, "total_paid": 0, "total_remaining": 0, "paid_pct": 0}

    @staticmethod
    def create(student_id: int, amount: float, status: str = 'paid',
               total_amount: float = 0, purpose: str = 'Hostel Fee') -> int:
        actual_total = total_amount if total_amount > 0 else amount
        paid_amount = actual_total if status == 'paid' else 0
        remaining   = max(actual_total - paid_amount, 0)
        date_paid   = datetime.datetime.utcnow() if status == 'paid' else None
        row = db.execute_write(
            """INSERT INTO payments
                 (student_id, amount, total_amount, paid_amount, remaining_amount,
                  purpose, status, date_paid)
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
               RETURNING payment_id""",
            (student_id, amount, actual_total, paid_amount,
             remaining, purpose, status, date_paid)
        )
        return dict(row)["payment_id"] if row else None

    @staticmethod
    def make_payment(payment_id: int, pay_amount: float):
        """Student pays against an existing pending fee record."""
        row = db.execute_one(
            "SELECT * FROM payments WHERE payment_id = %s", (payment_id,)
        )
        if not row:
            return None
        d = dict(row)
        new_paid  = float(d.get("paid_amount") or 0) + pay_amount
        new_remaining = max(float(d.get("total_amount") or 0) - new_paid, 0)
        new_status = "paid" if new_remaining <= 0 else "pending"
        db.execute_write(
            """UPDATE payments
               SET paid_amount = %s, remaining_amount = %s,
                   amount = %s, status = %s,
                   date_paid = CASE WHEN %s = 'paid' THEN CURRENT_TIMESTAMP ELSE date_paid END
               WHERE payment_id = %s""",
            (new_paid, new_remaining, new_paid, new_status, new_status, payment_id)
        )
        return {"payment_id": payment_id, "paid_amount": new_paid,
                "remaining_amount": new_remaining, "status": new_status}

    @staticmethod
    def get_by_id(payment_id: int):
        return db.execute_one(
            """SELECT p.*, s.name AS student_name, s.roll_no, s.email,
                      s.course AS department
               FROM payments p
               JOIN students s ON p.student_id = s.student_id
               WHERE p.payment_id = %s""",
            (payment_id,)
        )

    @staticmethod
    def update_status(payment_id: int, status: str):
        db.execute_write(
            "UPDATE payments SET status = %s WHERE payment_id = %s",
            (status, payment_id)
        )

    @staticmethod
    def delete(payment_id: int):
        db.execute_write("DELETE FROM payments WHERE payment_id = %s", (payment_id,))
