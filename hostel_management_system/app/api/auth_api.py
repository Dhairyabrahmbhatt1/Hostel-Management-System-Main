"""
POST /api/auth/login
POST /api/auth/logout    (stateless — client discards token)
GET  /api/auth/me        (returns current user info)
"""
import jwt
import datetime
from flask import Blueprint, request

from app import config
from app.services.auth_service import AuthService
from app.api.middleware import require_jwt, api_response

auth_api_bp = Blueprint("auth_api", __name__)


@auth_api_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    username = data.get("username", "").strip()
    password = data.get("password", "")

    if not username or not password:
        return api_response(message="username and password required", status=400)

    try:
        user = AuthService.login(username, password)
    except Exception as e:
        return api_response(message=str(e), status=503)

    if not user:
        return api_response(message="Invalid credentials", status=401)

    payload = {
        "id":       user["id"],
        "username": user["username"],
        "role":     user["role"],
        "exp":      datetime.datetime.utcnow() + datetime.timedelta(hours=config.JWT_EXPIRY_HOURS),
    }
    token = jwt.encode(payload, config.JWT_SECRET_KEY, algorithm="HS256")

    return api_response(
        data={"token": token, "role": user["role"], "username": user["username"]},
        message="Login successful"
    )


@auth_api_bp.route("/logout", methods=["POST"])
def logout():
    # JWT is stateless — instruct client to delete the token
    return api_response(message="Logged out. Please discard your token on the client.")


@auth_api_bp.route("/me", methods=["GET"])
@require_jwt
def me():
    from flask import g
    return api_response(data=g.current_user)

@auth_api_bp.route("/change-password", methods=["POST"])
@require_jwt
def change_password():
    from flask import g
    data = request.get_json(silent=True) or {}
    current_password = data.get("current_password")
    new_password = data.get("new_password")
    if not current_password or not new_password:
        return api_response(message="current_password and new_password required", status=400)
    try:
        AuthService.change_password(g.current_user["id"], current_password, new_password)
        return api_response(message="Password updated successfully")
    except ValueError as e:
        return api_response(message=str(e), status=400)
@auth_api_bp.route("/forgot-password/request", methods=["POST"])
def forgot_password_request():
    data = request.get_json(silent=True) or {}
    username = data.get("username")
    if not username:
        return api_response(message="Username required", status=400)
    try:
        res = AuthService.request_otp(username)
        return api_response(data=res, message=f"OTP sent to {res['masked_contact']}")
    except ValueError as e:
        return api_response(message=str(e), status=400)

@auth_api_bp.route("/forgot-password/verify", methods=["POST"])
def forgot_password_verify():
    data = request.get_json(silent=True) or {}
    username = data.get("username")
    otp_code = data.get("otp_code")
    if not username or not otp_code:
        return api_response(message="Username and OTP required", status=400)
    try:
        AuthService.verify_otp(username, otp_code)
        return api_response(message="OTP Verified")
    except ValueError as e:
        return api_response(message=str(e), status=400)

@auth_api_bp.route("/forgot-password/reset", methods=["POST"])
def forgot_password_reset():
    data = request.get_json(silent=True) or {}
    username = data.get("username")
    otp_code = data.get("otp_code")
    new_password = data.get("new_password")
    if not username or not otp_code or not new_password:
        return api_response(message="Missing required fields", status=400)
    try:
        AuthService.reset_password_with_otp(username, otp_code, new_password)
        return api_response(message="Password reset successfully")
    except ValueError as e:
        return api_response(message=str(e), status=400)
