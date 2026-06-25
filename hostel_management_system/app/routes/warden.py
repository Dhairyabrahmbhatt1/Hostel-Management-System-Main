from flask import Blueprint, render_template, request, redirect, url_for, session
from app.routes.decorators import login_required, role_required
from app.models.student_model import StudentModel
from app.services.room_service      import RoomService
from app.services.complaint_service import ComplaintService
from app.models.room_model import RoomModel

warden_bp = Blueprint("warden", __name__)


@warden_bp.route("/")
@warden_bp.route("/dashboard")
@login_required
@role_required("warden")
def dashboard():
    return redirect(url_for("warden.students"))


@warden_bp.route("/students")
@login_required
@role_required("warden")
def students():
    query = request.args.get("query", "").strip().lower()
    rows = StudentModel.get_all()
    if query:
        rows = [r for r in rows
                if query in r["name"].lower() or query in r["roll_no"].lower()]
    stats = _stats()
    return render_template("warden/students.html", students=rows, query=query, stats=stats)


@warden_bp.route("/rooms", methods=["GET", "POST"])
@login_required
@role_required("warden")
def rooms():
    error, success = None, None
    if request.method == "POST":
        action     = request.form.get("action")
        student_id = request.form.get("student_id", "")
        room_id    = request.form.get("room_id", "")
        try:
            if action == "allocate":
                RoomService.allocate_room(int(student_id), int(room_id))
                success = "Room allocated successfully!"
            elif action == "vacate":
                RoomService.vacate_room(int(student_id))
                success = "Room vacated successfully!"
        except Exception as e:
            error = str(e)

    all_rooms   = RoomService.get_all_rooms()
    avail_rooms = RoomService.get_available_rooms()
    all_students = StudentModel.get_all()
    stats        = _stats()
    return render_template("warden/rooms.html",
                           rooms=all_rooms, avail_rooms=avail_rooms,
                           students=all_students, stats=stats,
                           error=error, success=success)


@warden_bp.route("/complaints", methods=["GET", "POST"])
@login_required
@role_required("warden")
def complaints():
    error, success = None, None
    if request.method == "POST":
        complaint_id = request.form.get("complaint_id")
        status       = request.form.get("status")
        notes        = request.form.get("notes", "")
        try:
            ComplaintService.update_status(int(complaint_id), status, notes)
            success = "Complaint updated!"
        except Exception as e:
            error = str(e)

    status = request.args.get("status", "all")
    all_complaints = ComplaintService.get_all_complaints()
    if status != "all":
        all_complaints = [c for c in all_complaints if c["status"] == status]

    stats          = _stats()
    return render_template("warden/complaints.html",
                           complaints=all_complaints, stats=stats, status_filter=status,
                           statuses=ComplaintService.STATUSES,
                           error=error, success=success)


def _stats():
    return {
        "students":   len(StudentModel.get_all()),
        "rooms":      len(RoomModel.get_all()),
        "complaints": len(ComplaintService.get_pending_complaints()),
    }
