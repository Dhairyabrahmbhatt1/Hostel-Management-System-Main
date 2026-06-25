from flask import Blueprint, render_template, request, redirect, url_for, session
from app.routes.decorators import login_required, role_required
from app.models.student_model import StudentModel
from app.services.complaint_service import ComplaintService

student_bp = Blueprint("student", __name__)


def _get_student():
    return StudentModel.find_by_user_id(session["user"]["id"])


@student_bp.route("/")
@student_bp.route("/dashboard")
@login_required
@role_required("student")
def dashboard():
    return redirect(url_for("student.profile"))


@student_bp.route("/profile")
@login_required
@role_required("student")
def profile():
    student = _get_student()
    return render_template("student/profile.html", student=student)


@student_bp.route("/room")
@login_required
@role_required("student")
def room():
    student = _get_student()
    return render_template("student/room.html", student=student)


@student_bp.route("/complaints", methods=["GET", "POST"])
@login_required
@role_required("student")
def complaints():
    student = _get_student()
    error, success = None, None

    if request.method == "POST" and student:
        title    = request.form.get("title", "").strip()
        desc     = request.form.get("description", "").strip()
        category = request.form.get("category", "General")
        try:
            ComplaintService.submit(student["id"], title, desc, category)
            success = "Complaint submitted successfully!"
        except ValueError as e:
            error = str(e)

    complaints_list = ComplaintService.get_student_complaints(student["id"]) if student else []
    return render_template("student/complaints.html",
                           student=student,
                           complaints=complaints_list,
                           categories=ComplaintService.CATEGORIES,
                           error=error, success=success)
