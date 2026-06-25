from flask import Blueprint
from app.api.middleware import require_jwt, require_roles, api_response
from app.database.db_connection import db

reports_api_bp = Blueprint("reports_api", __name__)

@reports_api_bp.route("", methods=["GET"])
@require_jwt
@require_roles("admin")
def get_reports_data():
    financials = db.execute(
        "SELECT status, SUM(amount) as total FROM payments GROUP BY status"
    )
    complaints = db.execute(
        "SELECT status, COUNT(complaint_id) as total FROM complaints GROUP BY status"
    )
    return api_response(data={"financials": financials, "complaints": complaints})
