"""
POST /api/leave/apply     — student submits leave request
GET  /api/leave           — list leave requests (warden/admin: all; student: own)
PUT  /api/leave/<id>      — approve/reject (warden, admin)
"""
from flask import Blueprint, request, g
from app.database.db_connection import db
from app.models.student_model import StudentModel
from app.api.middleware import require_jwt, require_roles, api_response

leave_api_bp = Blueprint("leave_api", __name__)


@leave_api_bp.route("", methods=["GET"])
@require_jwt
def list_leave():
    user = g.current_user
    if user["role"] == "student":
        student = StudentModel.find_by_user_id(user["id"])
        if not student:
            return api_response(data=[], total=0)
        rows = db.execute(
            "SELECT * FROM leave_requests WHERE student_id = %s ORDER BY created_at DESC",
            (student["id"],)
        )
    else:
        status = request.args.get("status")
        q = "SELECT lr.*, s.name AS student_name, s.roll_no FROM leave_requests lr JOIN students s ON s.student_id = lr.student_id"
        params = []
        if status and status != "all":
            q += " WHERE lr.status = %s"
            params.append(status)
        q += " ORDER BY lr.created_at DESC"
        rows = db.execute(q, params or None)
    return api_response(data=rows, total=len(rows))


@leave_api_bp.route("/apply", methods=["POST"])
@require_jwt
@require_roles("student")
def apply_leave():
    d = request.get_json(silent=True) or {}
    reason    = d.get("reason", "").strip()
    from_date = d.get("from_date")
    to_date   = d.get("to_date")

    if not reason or not from_date or not to_date:
        return api_response(message="reason, from_date, and to_date required", status=400)

    student = StudentModel.find_by_user_id(g.current_user["id"])
    if not student:
        return api_response(message="No student profile found", status=404)

    row = db.execute_write(
        """INSERT INTO leave_requests (student_id, reason, from_date, to_date)
           VALUES (%s, %s, %s, %s) RETURNING leave_id""",
        (student["id"], reason, from_date, to_date)
    )
    lid = dict(row)["leave_id"] if row else None
    return api_response(data={"leave_id": lid}, message="Leave request submitted", status=201)


@leave_api_bp.route("/<int:leave_id>", methods=["PUT"])
@require_jwt
@require_roles("admin", "warden")
def review_leave(leave_id):
    d = request.get_json(silent=True) or {}
    status = d.get("status")
    notes  = d.get("notes", "")

    if status not in ("approved", "rejected"):
        return api_response(message="status must be approved or rejected", status=400)

    db.execute_write(
        """UPDATE leave_requests
           SET status = %s, review_notes = %s, reviewed_by = %s,
               updated_at = CURRENT_TIMESTAMP
           WHERE leave_id = %s""",
        (status, notes, g.current_user["id"], leave_id)
    )
    return api_response(message=f"Leave request {status}")
