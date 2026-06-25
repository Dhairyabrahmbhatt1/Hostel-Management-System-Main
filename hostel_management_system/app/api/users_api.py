"""
GET    /api/users          — list all (admin)
POST   /api/users          — create user (admin)
DELETE /api/users/<id>     — deactivate (admin)
"""
from flask import Blueprint, request, g

from app.models.user_model import UserModel
from app.services.auth_service import AuthService
from app.api.middleware import require_jwt, require_roles, api_response

users_api_bp = Blueprint("users_api", __name__)


@users_api_bp.route("", methods=["GET"])
@require_jwt
@require_roles("admin")
def list_users():
    users = UserModel.get_all()
    return api_response(data=users, total=len(users))


@users_api_bp.route("", methods=["POST"])
@require_jwt
@require_roles("admin")
def create_user():
    data = request.get_json(silent=True) or {}
    username = data.get("username", "").strip()
    password = data.get("password", "")
    role     = data.get("role", "student")

    if not username or not password:
        return api_response(message="username and password required", status=400)
    if role not in ("admin", "warden", "student"):
        return api_response(message="role must be admin, warden, or student", status=400)

    try:
        uid = AuthService.create_user(username, password, role)
        return api_response(data={"id": uid, "username": username, "role": role},
                            message="User created", status=201)
    except Exception as e:
        return api_response(message=str(e), status=409)


@users_api_bp.route("/<int:user_id>", methods=["DELETE"])
@require_jwt
@require_roles("admin")
def deactivate_user(user_id):
    me = g.current_user
    if me["id"] == user_id:
        return api_response(message="Cannot deactivate yourself", status=400)
    UserModel.deactivate(user_id)
    return api_response(message=f"User {user_id} deactivated")
