"""
GET    /api/notifications             — user's notifications
PATCH  /api/notifications/<id>/read   — mark one read
POST   /api/notifications/read-all    — mark all read
GET    /api/notifications/count       — unread count
"""
from flask import Blueprint, g
from app.api.middleware import require_jwt, api_response
from app.services.notification_service import NotificationService

notification_api_bp = Blueprint("notification_api", __name__)


@notification_api_bp.route("", methods=["GET"])
@require_jwt
def list_notifications():
    data = NotificationService.get_user_notifications(g.current_user["id"])
    return api_response(data=data, total=len(data))


@notification_api_bp.route("/count", methods=["GET"])
@require_jwt
def unread_count():
    count = NotificationService.get_unread_count(g.current_user["id"])
    return api_response(data={"unread": count})


@notification_api_bp.route("/<int:notification_id>/read", methods=["PATCH"])
@require_jwt
def mark_read(notification_id):
    NotificationService.mark_read(notification_id, g.current_user["id"])
    return api_response(message="Marked as read")


@notification_api_bp.route("/read-all", methods=["POST"])
@require_jwt
def mark_all_read():
    NotificationService.mark_all_read(g.current_user["id"])
    return api_response(message="All notifications marked as read")
