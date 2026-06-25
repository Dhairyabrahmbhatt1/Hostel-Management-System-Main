from flask import Blueprint, request
from app.api.middleware import require_jwt, require_roles, api_response
from app.models.visitor_model import VisitorModel

visitor_api_bp = Blueprint("visitor_api", __name__)

@visitor_api_bp.route("", methods=["GET"])
@require_jwt
@require_roles("admin", "warden")
def get_visitors():
    return api_response(data=VisitorModel.get_all())

@visitor_api_bp.route("", methods=["POST"])
@require_jwt
@require_roles("admin", "warden")
def add_visitor():
    d = request.get_json(silent=True) or {}
    name = d.get("visitor_name")
    purpose = d.get("purpose")
    student_id = d.get("student_id")
    if not name or not purpose:
        return api_response(status=400, message="visitor_name and purpose are required")
    vid = VisitorModel.create(name, purpose, student_id)
    return api_response(data={"visitor_id": vid}, message="Visitor logged", status=201)

@visitor_api_bp.route("/<int:visitor_id>/checkout", methods=["PUT"])
@require_jwt
@require_roles("admin", "warden")
def checkout_visitor(visitor_id):
    VisitorModel.check_out(visitor_id)
    return api_response(message="Visitor checked out")
