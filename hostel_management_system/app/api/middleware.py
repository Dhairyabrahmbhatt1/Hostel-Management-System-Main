"""
JWT middleware + RBAC decorators for the REST API.
Usage:
    @require_jwt
    @require_roles("admin", "warden")
    def my_view():
        user = g.current_user   # dict with id, username, role
"""
import jwt
from functools import wraps
from flask import request, jsonify, g
from app import config


def _extract_token():
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        return auth[7:]
    return None


def require_jwt(fn):
    """Decode & validate JWT; sets g.current_user on success."""
    @wraps(fn)
    def wrapper(*args, **kwargs):
        token = _extract_token()
        if not token:
            return jsonify({"error": "Missing Authorization header"}), 401
        try:
            payload = jwt.decode(
                token,
                config.JWT_SECRET_KEY,
                algorithms=["HS256"]
            )
            g.current_user = payload  # {id, username, role}
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Token expired"}), 401
        except jwt.InvalidTokenError:
            return jsonify({"error": "Invalid token"}), 401
        return fn(*args, **kwargs)
    return wrapper


def require_roles(*roles):
    """Must be used AFTER @require_jwt."""
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            user = getattr(g, "current_user", {})
            if user.get("role") not in roles:
                return jsonify({"error": "Forbidden — insufficient role"}), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator


def api_response(data=None, message="OK", status=200, **kwargs):
    """Standardised JSON envelope."""
    payload = {"status": "success" if status < 400 else "error", "message": message}
    if data is not None:
        payload["data"] = data
    payload.update(kwargs)
    return jsonify(payload), status
