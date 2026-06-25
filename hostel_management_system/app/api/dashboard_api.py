"""
GET /api/dashboard/admin    — admin analytics (enriched)
GET /api/dashboard/warden   — warden operations view
GET /api/dashboard/student  — student personal view
"""
from flask import Blueprint, g
from app.models.user_model        import UserModel
from app.models.student_model     import StudentModel
from app.models.room_model        import RoomModel
from app.database.db_connection   import db
from app.services.complaint_service import ComplaintService
from app.services.notification_service import NotificationService
from app.api.middleware import require_jwt, require_roles, api_response

dashboard_api_bp = Blueprint("dashboard_api", __name__)


def _room_stats(rooms):
    total    = len(rooms)
    full     = sum(1 for r in rooms if r["occupied"] >= r["capacity"])
    available = total - full
    total_beds    = sum(r["capacity"] for r in rooms)
    occupied_beds = sum(r["occupied"]  for r in rooms)
    return {
        "total_rooms":     total,
        "full_rooms":      full,
        "available_rooms": available,
        "total_beds":      total_beds,
        "occupied_beds":   occupied_beds,
        "occupancy_pct":   round(occupied_beds / total_beds * 100, 1) if total_beds else 0,
    }


def _complaint_stats(complaints):
    return {
        "total":       len(complaints),
        "pending":     sum(1 for c in complaints if c["status"] == "pending"),
        "in_progress": sum(1 for c in complaints if c["status"] == "in_progress"),
        "resolved":    sum(1 for c in complaints if c["status"] == "resolved"),
        "withdrawn":   sum(1 for c in complaints if c["status"] == "withdrawn"),
    }


def _payment_summary():
    row = db.execute_one(
        """SELECT
             COALESCE(SUM(CASE WHEN status='paid'    THEN paid_amount    ELSE 0 END), 0) AS total_collected,
             COALESCE(SUM(remaining_amount), 0) AS total_pending,
             COUNT(*) AS total_records,
             SUM(CASE WHEN status='paid' THEN 1 ELSE 0 END) AS paid_count
           FROM payments"""
    )
    if row:
        d = dict(row)
        return {
            "total_collected": float(d.get("total_collected") or 0),
            "total_pending":   float(d.get("total_pending")   or 0),
            "total_records":   int(d.get("total_records")     or 0),
            "paid_count":      int(d.get("paid_count")        or 0),
        }
    return {"total_collected": 0, "total_pending": 0, "total_records": 0, "paid_count": 0}


def _recent_activities(limit: int = 8):
    """Union of recent complaints, payments, and room changes."""
    rows = db.execute(
        """(SELECT 'complaint' AS type, c.complaint_id AS ref_id,
                   s.name AS actor, c.title AS detail,
                   c.status, c.created_at AS ts
            FROM complaints c JOIN students s ON c.student_id = s.student_id
            WHERE c.status != 'deleted'
            ORDER BY c.created_at DESC LIMIT 5)
           UNION ALL
           (SELECT 'payment' AS type, p.payment_id AS ref_id,
                   s.name AS actor,
                   CONCAT('₹', p.amount, ' — ', p.purpose) AS detail,
                   p.status, p.created_at AS ts
            FROM payments p JOIN students s ON p.student_id = s.student_id
            ORDER BY p.created_at DESC LIMIT 3)
           ORDER BY ts DESC LIMIT %s""",
        (limit,)
    )
    return rows


@dashboard_api_bp.route("/admin", methods=["GET"])
@require_jwt
@require_roles("admin")
def admin_dashboard():
    users      = UserModel.get_all()
    students   = StudentModel.get_all()
    rooms      = RoomModel.get_all()
    complaints = ComplaintService.get_all_complaints()

    data = {
        "users": {
            "total": len(users),
            "by_role": {
                "admin":   sum(1 for u in users if u["role"] == "admin"),
                "warden":  sum(1 for u in users if u["role"] == "warden"),
                "student": sum(1 for u in users if u["role"] == "student"),
            }
        },
        "students":         {"total": len(students)},
        "rooms":            _room_stats(rooms),
        "complaints":       _complaint_stats(complaints),
        "payments":         _payment_summary(),
        "recent_complaints": complaints[:5],
        "recent_activities": _recent_activities(8),
    }
    return api_response(data=data)


@dashboard_api_bp.route("/warden", methods=["GET"])
@require_jwt
@require_roles("admin", "warden")
def warden_dashboard():
    students   = StudentModel.get_all()
    rooms      = RoomModel.get_all()
    complaints = ComplaintService.get_all_complaints()

    # Pending room change requests count
    pending_changes = db.execute_one(
        "SELECT COUNT(*) as cnt FROM room_change_requests WHERE status='pending'"
    )
    pending_room_changes = int(dict(pending_changes or {}).get("cnt", 0))

    unallocated = sum(1 for s in students if not s.get("room_id"))
    data = {
        "students":              {"total": len(students), "unallocated": unallocated},
        "rooms":                 _room_stats(rooms),
        "complaints":            _complaint_stats(complaints),
        "pending_room_changes":  pending_room_changes,
        "pending_complaints":    [c for c in complaints if c["status"] == "pending"][:10],
        "recent_activities":     _recent_activities(6),
    }
    return api_response(data=data)


@dashboard_api_bp.route("/student", methods=["GET"])
@require_jwt
@require_roles("student")
def student_dashboard():
    from app.models.payment_model import PaymentModel

    student = StudentModel.find_by_user_id(g.current_user["id"])
    if not student:
        return api_response(message="No student profile found", status=404)

    complaints = ComplaintService.get_student_complaints(student["id"])
    room = None
    if student.get("room_id"):
        room = RoomModel.find_by_id(student["room_id"])

    fee_summary = PaymentModel.get_fee_summary(student["id"])

    unread_count = NotificationService.get_unread_count(g.current_user["id"])

    data = {
        "profile":            student,
        "room":               room,
        "complaints":         _complaint_stats(complaints),
        "recent_complaints":  complaints[:5],
        "fee_summary":        fee_summary,
        "unread_notifications": unread_count,
    }
    return api_response(data=data)
