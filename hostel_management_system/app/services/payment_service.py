from app.models.payment_model import PaymentModel
import datetime


class PaymentService:

    @staticmethod
    def get_all_payments():
        return PaymentModel.get_all()

    @staticmethod
    def get_student_payments(student_id: int):
        return PaymentModel.get_by_student(student_id)

    @staticmethod
    def get_fee_summary(student_id: int):
        return PaymentModel.get_fee_summary(student_id)

    @staticmethod
    def issue_payment(student_id: int, amount: float, status: str = 'pending',
                      total_amount: float = 0, purpose: str = 'Hostel Fee'):
        if amount <= 0:
            raise ValueError("Amount must be greater than zero.")
        return PaymentModel.create(student_id, amount, status,
                                   total_amount=total_amount or amount,
                                   purpose=purpose)

    @staticmethod
    def make_payment(payment_id: int, pay_amount: float, student_id: int):
        """Student pays against a specific fee record."""
        payment = PaymentModel.get_by_id(payment_id)
        if not payment:
            raise ValueError("Payment record not found.")
        if dict(payment)["student_id"] != student_id:
            raise PermissionError("You cannot pay for another student's fee.")
        if pay_amount <= 0:
            raise ValueError("Pay amount must be greater than zero.")
        remaining = float(dict(payment).get("remaining_amount") or
                          dict(payment).get("amount") or 0)
        if pay_amount > remaining + 0.01:
            raise ValueError(f"Amount exceeds remaining due (₹{remaining:.2f}).")
        return PaymentModel.make_payment(payment_id, pay_amount)

    @staticmethod
    def generate_receipt(payment_id: int):
        """Returns structured receipt dict for UI rendering."""
        payment = PaymentModel.get_by_id(payment_id)
        if not payment:
            raise ValueError("Payment not found.")
        d = dict(payment)
        return {
            "receipt_no": f"HMS-RCPT-{str(payment_id).zfill(6)}",
            "payment_id": payment_id,
            "student_name": d.get("student_name"),
            "roll_no":      d.get("roll_no"),
            "email":        d.get("email"),
            "department":   d.get("department"),
            "purpose":      d.get("purpose", "Hostel Fee"),
            "total_amount": float(d.get("total_amount") or d.get("amount") or 0),
            "paid_amount":  float(d.get("paid_amount")  or d.get("amount") or 0),
            "remaining_amount": float(d.get("remaining_amount") or 0),
            "status":       d.get("status"),
            "date_paid":    str(d.get("date_paid") or ""),
            "issued_at":    datetime.datetime.utcnow().isoformat(),
        }

    @staticmethod
    def update_payment_status(payment_id: int, status: str):
        if status not in ('paid', 'unpaid', 'pending', 'failed'):
            raise ValueError("Invalid payment status.")
        PaymentModel.update_status(payment_id, status)

    @staticmethod
    def delete_payment(payment_id: int):
        PaymentModel.delete(payment_id)
