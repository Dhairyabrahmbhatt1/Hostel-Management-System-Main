"""
GET /api/export/payments    — CSV (admin/warden, ?from=&to=&status=)
GET /api/export/students    — CSV (admin)
GET /api/export/complaints  — CSV (admin/warden, ?from=&to=&status=)
"""
from flask import Blueprint, request, Response
from app.api.middleware import require_jwt, require_roles
from app.services.export_service import ExportService

export_api_bp = Blueprint("export_api", __name__)


@export_api_bp.route("/payments", methods=["GET"])
@require_jwt
@require_roles("admin", "warden")
def export_payments():
    from_date = request.args.get("from")
    to_date   = request.args.get("to")
    status    = request.args.get("status")
    csv_bytes = ExportService.payments_csv(from_date, to_date, status)
    return Response(
        csv_bytes,
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=payments_export.csv"}
    )


@export_api_bp.route("/students", methods=["GET"])
@require_jwt
@require_roles("admin")
def export_students():
    csv_bytes = ExportService.students_csv()
    return Response(
        csv_bytes,
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=students_export.csv"}
    )


@export_api_bp.route("/complaints", methods=["GET"])
@require_jwt
@require_roles("admin", "warden")
def export_complaints():
    from_date = request.args.get("from")
    to_date   = request.args.get("to")
    status    = request.args.get("status")
    csv_bytes = ExportService.complaints_csv(from_date, to_date, status)
    return Response(
        csv_bytes,
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=complaints_export.csv"}
    )
