"""
GET  /api/room-requests         — list (warden/admin: all; student: own)
POST /api/room-requests         — student submits room change request
PUT  /api/room-requests/<id>    — warden/admin approves or rejects
"""
from flask import Blueprint, request, g
from app.api.middleware import require_jwt, require_roles, api_response
from app.models.student_model      import StudentModel
from app.services.room_change_service import RoomChangeService

room_change_api_bp = Blueprint("room_change_api", __name__)


@room_change_api_bp.route("", methods=["GET"])
@require_jwt
def list_requests():
    user = g.current_user
    if user["role"] == "student":
        student = StudentModel.find_by_user_id(user["id"])
        if not student:
            return api_response(data=[], total=0)
        data = RoomChangeService.get_student_requests(student["id"])
    else:
        data = RoomChangeService.get_all_requests()
    return api_response(data=data, total=len(data))


@room_change_api_bp.route("", methods=["POST"])
@require_jwt
@require_roles("student")
def submit_request():
    d = request.get_json(silent=True) or {}
    requested_room_id = d.get("requested_room_id")
    reason            = (d.get("reason") or "").strip()

    student = StudentModel.find_by_user_id(g.current_user["id"])
    if not student:
        return api_response(message="No student profile found", status=404)

    current_room_id = student.get("room_id") or student.get("room_no")

    if not requested_room_id:
        return api_response(message="requested_room_id is required", status=400)
    if not reason:
        return api_response(message="reason is required", status=400)

    try:
        rid = RoomChangeService.request_change(
            student["id"],
            student.get("room_id"),
            int(requested_room_id),
            reason
        )
        return api_response(data={"request_id": rid}, message="Room change request submitted", status=201)
    except ValueError as e:
        return api_response(message=str(e), status=400)


@room_change_api_bp.route("/<int:request_id>", methods=["PUT"])
@require_jwt
@require_roles("admin", "warden")
def review_request(request_id):
    d = request.get_json(silent=True) or {}
    status = d.get("status")
    notes  = d.get("notes", "")

    if status not in ("approved", "rejected"):
        return api_response(message="status must be 'approved' or 'rejected'", status=400)

    try:
        result = RoomChangeService.review(request_id, status, g.current_user["id"], notes)
        return api_response(data=result, message=f"Request {status}")
    except ValueError as e:
        return api_response(message=str(e), status=400)
