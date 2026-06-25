"""
GET    /api/complaints             — list (role-aware, admin sees deleted)
POST   /api/complaints             — submit (student)
GET    /api/complaints/<id>        — get one
PUT    /api/complaints/<id>        — update status/notes/priority (warden, admin)
PATCH  /api/complaints/<id>/withdraw — student withdraws own pending complaint
DELETE /api/complaints/<id>        — soft delete (admin only)
"""
import os
from flask import Blueprint, request, g

from app.models.student_model       import StudentModel
from app.services.complaint_service import ComplaintService
from app.api.middleware import require_jwt, require_roles, api_response

complaints_api_bp = Blueprint("complaints_api", __name__)

UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), "..", "static", "uploads", "complaints")
os.makedirs(UPLOAD_FOLDER, exist_ok=True)


@complaints_api_bp.route("", methods=["GET"])
@require_jwt
def list_complaints():
    user = g.current_user
    include_deleted = user["role"] == "admin"

    if user["role"] == "student":
        student = StudentModel.find_by_user_id(user["id"])
        if not student:
            return api_response(data=[], total=0)
        data = ComplaintService.get_student_complaints(student["id"])
    else:
        status = request.args.get("status")
        timeframe = request.args.get("timeframe")
        data = ComplaintService.get_all_complaints(include_deleted=include_deleted, timeframe=timeframe)
        if status and status not in ("all", ""):
            data = [c for c in data if c["status"] == status]

    return api_response(data=data, total=len(data))


@complaints_api_bp.route("", methods=["POST"])
@require_jwt
@require_roles("student")
def submit_complaint():
    d = request.get_json(silent=True) or {}
    title       = d.get("title", "").strip()
    description = d.get("description", "").strip()
    category    = d.get("category", "General")
    priority    = d.get("priority", "medium")

    if not title:
        return api_response(message="title is required", status=400)

    student = StudentModel.find_by_user_id(g.current_user["id"])
    if not student:
        return api_response(message="No student profile found", status=404)

    try:
        cid = ComplaintService.submit(student["id"], title, description, category, priority)
        return api_response(data={"complaint_id": cid}, message="Complaint submitted", status=201)
    except ValueError as e:
        return api_response(message=str(e), status=400)


@complaints_api_bp.route("/<int:complaint_id>", methods=["GET"])
@require_jwt
def get_complaint(complaint_id):
    from app.models.complaint_model import ComplaintModel
    c = ComplaintModel.find_by_id(complaint_id)
    if not c:
        return api_response(message="Not found", status=404)
    return api_response(data=c)


@complaints_api_bp.route("/<int:complaint_id>", methods=["PUT"])
@require_jwt
@require_roles("admin", "warden")
def update_complaint(complaint_id):
    d = request.get_json(silent=True) or {}
    status   = d.get("status")
    notes    = d.get("notes", "")
    priority = d.get("priority")

    if priority:
        try:
            ComplaintService.assign_priority(complaint_id, priority)
        except ValueError as e:
            return api_response(message=str(e), status=400)

    if status:
        if status not in ComplaintService.STATUSES:
            return api_response(message=f"status must be one of {ComplaintService.STATUSES}", status=400)
        try:
            ComplaintService.update_status(complaint_id, status, notes)
        except Exception as e:
            return api_response(message=str(e), status=400)

    return api_response(message="Complaint updated")


@complaints_api_bp.route("/<int:complaint_id>/edit", methods=["PATCH"])
@require_jwt
@require_roles("student")
def edit_complaint(complaint_id):
    """Student edits title/description of their own PENDING complaint."""
    d = request.get_json(silent=True) or {}
    title       = d.get("title", "").strip()
    description = d.get("description", "").strip()
    if not title:
        return api_response(message="title is required", status=400)

    student = StudentModel.find_by_user_id(g.current_user["id"])
    if not student:
        return api_response(message="No student profile found", status=404)

    # Ownership check
    from app.models.complaint_model import ComplaintModel
    c = ComplaintModel.find_by_id(complaint_id)
    if not c or dict(c)["student_id"] != student["id"]:
        return api_response(message="Forbidden", status=403)
    if dict(c)["status"] != "pending":
        return api_response(message="Can only edit pending complaints", status=400)

    ComplaintService.edit(complaint_id, title, description)
    return api_response(message="Complaint updated")


@complaints_api_bp.route("/<int:complaint_id>/withdraw", methods=["PATCH"])
@require_jwt
@require_roles("student")
def withdraw_complaint(complaint_id):
    student = StudentModel.find_by_user_id(g.current_user["id"])
    if not student:
        return api_response(message="No student profile found", status=404)

    success = ComplaintService.withdraw(complaint_id, student["id"])
    if not success:
        return api_response(message="Cannot withdraw — complaint not pending or not yours", status=400)
    return api_response(message="Complaint withdrawn")


@complaints_api_bp.route("/<int:complaint_id>", methods=["DELETE"])
@require_jwt
@require_roles("admin")
def delete_complaint(complaint_id):
    ComplaintService.soft_delete(complaint_id)
    return api_response(message="Complaint deleted")
