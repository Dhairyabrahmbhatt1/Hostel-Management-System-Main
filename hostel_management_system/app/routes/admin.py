from flask import Blueprint, render_template, request, redirect, url_for, session
from app.routes.decorators import login_required, role_required
from app.models.user_model    import UserModel
from app.models.student_model import StudentModel
from app.models.room_model    import RoomModel
from app.services.auth_service      import AuthService
from app.services.room_service      import RoomService
from app.services.complaint_service import ComplaintService

admin_bp = Blueprint("admin", __name__)


@admin_bp.route("/")
@admin_bp.route("/dashboard")
@login_required
@role_required("admin")
def dashboard():
    return redirect(url_for("admin.reports"))


# ── Users ─────────────────────────────────────────────────────────────────────
@admin_bp.route("/users", methods=["GET", "POST"])
@login_required
@role_required("admin")
def users():
    error, success = None, None
    if request.method == "POST":
        action = request.form.get("action")
        try:
            if action == "create":
                AuthService.create_user(
                    request.form["username"].strip(),
                    request.form["password"],
                    request.form["role"],
                )
                success = "User created successfully!"
            elif action == "deactivate":
                uid = int(request.form["user_id"])
                if uid == session["user"]["id"]:
                    error = "You cannot deactivate yourself."
                else:
                    UserModel.deactivate(uid)
                    success = "User deactivated."
        except Exception as e:
            error = str(e)

    all_users = UserModel.get_all()
    return render_template("admin/users.html", users=all_users,
                           error=error, success=success, stats=_stats())


# ── Students ──────────────────────────────────────────────────────────────────
@admin_bp.route("/students", methods=["GET", "POST"])
@login_required
@role_required("admin")
def students():
    error, success = None, None
    if request.method == "POST":
        action = request.form.get("action")
        try:
            if action == "create":
                StudentModel.create(
                    int(request.form["user_id"]),
                    request.form["name"].strip(),
                    request.form["roll_no"].strip().upper(),
                    request.form["department"].strip(),
                    int(request.form["year"]),
                    request.form["phone"].strip(),
                    request.form["email"].strip(),
                )
                success = "Student profile created!"
            elif action == "delete":
                StudentModel.delete(int(request.form["student_id"]))
                success = "Student deleted."
        except Exception as e:
            error = str(e)

    query = request.args.get("query", "").lower()
    all_students = StudentModel.get_all()
    if query:
        all_students = [s for s in all_students if query in s["name"].lower()]

    return render_template("admin/students.html", students=all_students, query=request.args.get("query", ""),
                           error=error, success=success, stats=_stats())


# ── Rooms ─────────────────────────────────────────────────────────────────────
@admin_bp.route("/rooms", methods=["GET", "POST"])
@login_required
@role_required("admin")
def rooms():
    error, success = None, None
    if request.method == "POST":
        action = request.form.get("action")
        try:
            if action == "create":
                RoomService.add_room(
                    request.form["room_no"].strip().upper(),
                    request.form["block"].strip().upper(),
                    int(request.form["floor"]),
                    int(request.form["capacity"]),
                    request.form["room_type"],
                )
                success = "Room added!"
            elif action == "delete":
                RoomService.delete_room(int(request.form["room_id"]))
                success = "Room deleted."
        except Exception as e:
            error = str(e)

    all_rooms = RoomModel.get_all()
    return render_template("admin/rooms.html", rooms=all_rooms,
                           error=error, success=success, stats=_stats())


# ── Reports / Dashboard ───────────────────────────────────────────────────────
@admin_bp.route("/reports")
@login_required
@role_required("admin")
def reports():
    users      = UserModel.get_all()
    students   = StudentModel.get_all()
    rooms      = RoomModel.get_all()
    complaints = ComplaintService.get_all_complaints()
    total_students = len(students)
    total_rooms = len(rooms)
    available_rooms = sum(r["capacity"] - r["occupied"] for r in rooms)
    pending_complaints = len([c for c in complaints if c["status"] == "pending"])

    stats = {
        "total_users":     len(users),
        "total_students":  total_students,
        "total_rooms":     total_rooms,
        "available_rooms": available_rooms,
        "pending_complaints": pending_complaints,
    }
    return render_template("admin/reports.html", stats=stats,
                           complaints=complaints, sidebar_stats=_stats())


def _stats():
    return {
        "users":      len(UserModel.get_all()),
        "students":   len(StudentModel.get_all()),
        "rooms":      len(RoomModel.get_all()),
        "complaints": len(ComplaintService.get_pending_complaints()),
    }
