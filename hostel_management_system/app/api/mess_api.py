"""
GET    /api/mess                       — weekly grid (legacy)
PUT    /api/mess                       — update weekly item (warden/admin)
GET    /api/mess/daily?date=YYYY-MM-DD — daily menu (all)
PUT    /api/mess/daily                 — upsert daily menu (warden/admin)
POST   /api/mess/upload                — upload image for daily menu (warden/admin)
POST   /api/mess/off                   — student marks mess off for a date
DELETE /api/mess/off/<date>            — student unmarks mess off
GET    /api/mess/off/status            — student checks mess off status for date
GET    /api/mess/off/list?date=...     — admin/warden: see who's off on a date
"""
import os
from datetime import date as date_type
from flask import Blueprint, request, g, current_app
from werkzeug.utils import secure_filename

from app.api.middleware import require_jwt, require_roles, api_response
from app.models.mess_model   import MessModel
from app.models.student_model import StudentModel

mess_api_bp = Blueprint("mess_api", __name__)

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}

def _allowed(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


# ── Weekly menu (existing) ────────────────────────────────────────────────────
@mess_api_bp.route("", methods=["GET"])
@require_jwt
def get_mess_menu():
    return api_response(data=MessModel.get_menu())


@mess_api_bp.route("", methods=["PUT"])
@require_jwt
@require_roles("admin", "warden")
def update_mess_menu():
    d = request.get_json(silent=True) or {}
    day   = d.get("day_of_week")
    meal  = d.get("meal_type")
    items = d.get("items")
    if not day or not meal or not items:
        return api_response(status=400, message="day_of_week, meal_type and items are required")
    MessModel.update_menu(day, meal, items)
    return api_response(message="Menu updated")


# ── Daily menu ────────────────────────────────────────────────────────────────
@mess_api_bp.route("/daily", methods=["GET"])
@require_jwt
def get_daily_menu():
    date_str = request.args.get("date", str(date_type.today()))
    row = MessModel.get_daily_menu(date_str)
    return api_response(data=dict(row) if row else None)


@mess_api_bp.route("/daily", methods=["PUT"])
@require_jwt
@require_roles("admin", "warden")
def upsert_daily_menu():
    d = request.get_json(silent=True) or {}
    date_str  = d.get("date", str(date_type.today()))
    breakfast = d.get("breakfast")
    lunch     = d.get("lunch")
    dinner    = d.get("dinner")
    image_url = d.get("image_url")
    MessModel.upsert_daily(date_str, breakfast, lunch, dinner, image_url,
                           created_by=g.current_user["id"])
    return api_response(message="Daily menu saved")


@mess_api_bp.route("/upcoming", methods=["GET"])
@require_jwt
def get_upcoming():
    days = int(request.args.get("days", 7))
    rows = MessModel.get_upcoming_menu(min(days, 30))
    return api_response(data=rows)


# ── Image upload ──────────────────────────────────────────────────────────────
@mess_api_bp.route("/upload", methods=["POST"])
@require_jwt
@require_roles("admin", "warden")
def upload_menu_image():
    if "image" not in request.files:
        return api_response(message="No image file provided", status=400)
    f = request.files["image"]
    if f.filename == "" or not _allowed(f.filename):
        return api_response(message="Invalid file. Allowed: png, jpg, jpeg, webp", status=400)

    upload_dir = os.path.join(
        current_app.static_folder or "app/static", "uploads", "mess"
    )
    os.makedirs(upload_dir, exist_ok=True)
    filename = secure_filename(f.filename)
    timestamp = str(int(__import__("time").time()))
    unique_name = f"{timestamp}_{filename}"
    f.save(os.path.join(upload_dir, unique_name))

    url = f"/static/uploads/mess/{unique_name}"
    return api_response(data={"image_url": url}, message="Image uploaded", status=201)


# ── Mess Off ─────────────────────────────────────────────────────────────────
@mess_api_bp.route("/off", methods=["POST"])
@require_jwt
@require_roles("student")
def mark_mess_off():
    d = request.get_json(silent=True) or {}
    date_str = d.get("date", str(date_type.today()))
    student = StudentModel.find_by_user_id(g.current_user["id"])
    if not student:
        return api_response(message="No student profile", status=404)
    MessModel.mark_mess_off(student["id"], date_str)
    return api_response(message=f"Marked mess off for {date_str}")


@mess_api_bp.route("/off/<date_str>", methods=["DELETE"])
@require_jwt
@require_roles("student")
def unmark_mess_off(date_str):
    student = StudentModel.find_by_user_id(g.current_user["id"])
    if not student:
        return api_response(message="No student profile", status=404)
    MessModel.unmark_mess_off(student["id"], date_str)
    return api_response(message=f"Mess off removed for {date_str}")


@mess_api_bp.route("/off/status", methods=["GET"])
@require_jwt
@require_roles("student")
def mess_off_status():
    date_str = request.args.get("date", str(date_type.today()))
    student = StudentModel.find_by_user_id(g.current_user["id"])
    if not student:
        return api_response(data={"is_off": False})
    is_off = MessModel.get_mess_off_status(student["id"], date_str)
    return api_response(data={"is_off": is_off, "date": date_str})


@mess_api_bp.route("/off/list", methods=["GET"])
@require_jwt
@require_roles("admin", "warden")
def mess_off_list():
    date_str = request.args.get("date", str(date_type.today()))
    rows = MessModel.get_mess_off_by_date(date_str)
    return api_response(data=rows, total=len(rows))
