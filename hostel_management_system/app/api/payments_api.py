"""
GET  /api/payments              — list (admin: all; student: own)
GET  /api/payments/summary      — student fee summary (total/paid/remaining)
POST /api/payments              — record payment (admin/warden)
POST /api/payments/pay          — student pays remaining amount
GET  /api/payments/<id>         — get one payment
GET  /api/payments/<id>/receipt — receipt data for UI
"""
from flask import Blueprint, request, g
from app.models.student_model   import StudentModel
from app.services.payment_service import PaymentService
from app.api.middleware import require_jwt, require_roles, api_response

payments_api_bp = Blueprint("payments_api", __name__)

VALID_STATUSES = ("paid", "unpaid", "pending", "failed")


@payments_api_bp.route("", methods=["GET"])
@require_jwt
def list_payments():
    user = g.current_user
    if user["role"] == "student":
        student = StudentModel.find_by_user_id(user["id"])
        if not student:
            return api_response(data=[], total=0)
        data = PaymentService.get_student_payments(student["id"])
    else:
        data = PaymentService.get_all_payments()
    return api_response(data=data, total=len(data))


@payments_api_bp.route("/summary", methods=["GET"])
@require_jwt
@require_roles("student")
def payment_summary():
    student = StudentModel.find_by_user_id(g.current_user["id"])
    if not student:
        return api_response(message="No student profile found", status=404)
    summary = PaymentService.get_fee_summary(student["id"])
    # Also include individual payment records
    payments = PaymentService.get_student_payments(student["id"])
    return api_response(data={"summary": summary, "payments": payments})


@payments_api_bp.route("", methods=["POST"])
@require_jwt
@require_roles("admin", "warden")
def create_payment():
    d = request.get_json(silent=True) or {}
    student_id   = d.get("student_id")
    amount       = d.get("amount")
    total_amount = d.get("total_amount", amount)
    status       = d.get("status", "pending")
    purpose      = d.get("purpose", "Hostel Fee")

    if not student_id or not amount:
        return api_response(message="student_id and amount required", status=400)
    if status not in VALID_STATUSES:
        return api_response(message=f"status must be one of {VALID_STATUSES}", status=400)

    try:
        pid = PaymentService.issue_payment(
            int(student_id), float(amount), status,
            total_amount=float(total_amount or amount),
            purpose=purpose
        )
        return api_response(data={"payment_id": pid}, message="Payment recorded", status=201)
    except ValueError as e:
        return api_response(message=str(e), status=400)


@payments_api_bp.route("/pay", methods=["POST"])
@require_jwt
@require_roles("student")
def student_pay():
    """Student pays against their pending fee record."""
    d = request.get_json(silent=True) or {}
    payment_id = d.get("payment_id")
    pay_amount = d.get("amount")

    if not payment_id or not pay_amount:
        return api_response(message="payment_id and amount required", status=400)

    student = StudentModel.find_by_user_id(g.current_user["id"])
    if not student:
        return api_response(message="No student profile found", status=404)

    try:
        result = PaymentService.make_payment(int(payment_id), float(pay_amount), student["id"])
        return api_response(data=result, message="Payment successful")
    except (ValueError, PermissionError) as e:
        return api_response(message=str(e), status=400)


@payments_api_bp.route("/<int:payment_id>", methods=["GET"])
@require_jwt
def get_payment(payment_id):
    from app.models.payment_model import PaymentModel
    row = PaymentModel.get_by_id(payment_id)
    if not row:
        return api_response(message="Payment not found", status=404)
    d = dict(row)
    if g.current_user["role"] == "student":
        student = StudentModel.find_by_user_id(g.current_user["id"])
        if not student or d["student_id"] != student["id"]:
            return api_response(message="Forbidden", status=403)
    return api_response(data=d)


@payments_api_bp.route("/<int:payment_id>/receipt", methods=["GET"])
@require_jwt
def get_receipt(payment_id):
    try:
        receipt = PaymentService.generate_receipt(payment_id)
        # Enforce ownership for students
        if g.current_user["role"] == "student":
            student = StudentModel.find_by_user_id(g.current_user["id"])
            from app.models.payment_model import PaymentModel
            p = PaymentModel.get_by_id(payment_id)
            if not student or not p or dict(p)["student_id"] != student["id"]:
                return api_response(message="Forbidden", status=403)
        return api_response(data=receipt)
    except ValueError as e:
        return api_response(message=str(e), status=404)
