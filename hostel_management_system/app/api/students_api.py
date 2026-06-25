"""
GET    /api/students           — list all students (admin, warden)
POST   /api/students           — create student profile (admin)
GET    /api/students/<id>      — get one student
PUT    /api/students/<id>      — update student (admin, warden)
DELETE /api/students/<id>      — delete student (admin)
GET    /api/students/me        — current student's own profile
"""
from flask import Blueprint, request, g

from app.models.student_model import StudentModel
from app.api.middleware import require_jwt, require_roles, api_response

students_api_bp = Blueprint("students_api", __name__)


@students_api_bp.route("", methods=["GET"])
@require_jwt
@require_roles("admin", "warden")
def list_students():
    query = request.args.get("q", "").strip().lower()
    students = StudentModel.get_all()
    if query:
        students = [s for s in students
                    if query in s["name"].lower() or query in s["roll_no"].lower()]
    return api_response(data=students, total=len(students))


@students_api_bp.route("/me", methods=["GET"])
@require_jwt
@require_roles("student")
def my_profile():
    student = StudentModel.find_by_user_id(g.current_user["id"])
    if not student:
        return api_response(message="No student profile found", status=404)
    return api_response(data=student)


@students_api_bp.route("/<int:student_id>", methods=["GET"])
@require_jwt
@require_roles("admin", "warden")
def get_student(student_id):
    student = StudentModel.find_by_id(student_id)
    if not student:
        return api_response(message="Student not found", status=404)
    return api_response(data=student)


@students_api_bp.route("", methods=["POST"])
@require_jwt
@require_roles("admin", "warden")
def create_student():
    d = request.get_json(silent=True) or {}
    required = ["user_id", "name", "roll_no"]
    for f in required:
        if not d.get(f):
            return api_response(message=f"{f} is required", status=400)
    try:
        sid = StudentModel.create(
            int(d["user_id"]),
            d["name"].strip(),
            d["roll_no"].strip().upper(),
            d.get("department", ""),
            int(d["year"]) if d.get("year") else None,
            d.get("phone", ""),
            d.get("email", ""),
        )
        return api_response(data={"student_id": sid}, message="Student created", status=201)
    except Exception as e:
        return api_response(message=str(e), status=409)


@students_api_bp.route("/<int:student_id>", methods=["PUT"])
@require_jwt
@require_roles("admin", "warden")
def update_student(student_id):
    d = request.get_json(silent=True) or {}
    student = StudentModel.find_by_id(student_id)
    if not student:
        return api_response(message="Student not found", status=404)
    # Only update provided fields
    updates = {}
    for col in ("name", "course", "year", "contact", "email"):
        if col in d:
            updates[col] = d[col]
    if updates:
        StudentModel.update(student_id, **updates)
    return api_response(message="Student updated")


@students_api_bp.route("/<int:student_id>", methods=["DELETE"])
@require_jwt
@require_roles("admin")
def delete_student(student_id):
    StudentModel.delete(student_id)
    return api_response(message=f"Student {student_id} deleted")
