"""
GET  /api/rooms                — list all rooms
POST /api/rooms                — add room (admin)
GET  /api/rooms/<id>           — get one room
PUT  /api/rooms/<id>           — update room (admin)
DELETE /api/rooms/<id>         — delete room (admin)
POST /api/rooms/assign         — assign student to room (warden)
POST /api/rooms/vacate         — vacate student room (warden)
GET  /api/rooms/available      — list available rooms
"""
from flask import Blueprint, request

from app.models.room_model import RoomModel
from app.services.room_service import RoomService
from app.api.middleware import require_jwt, require_roles, api_response

rooms_api_bp = Blueprint("rooms_api", __name__)


@rooms_api_bp.route("", methods=["GET"])
@require_jwt
def list_rooms():
    rooms = RoomModel.get_all()
    return api_response(data=rooms, total=len(rooms))


@rooms_api_bp.route("/available", methods=["GET"])
@require_jwt
def available_rooms():
    rooms = RoomService.get_available_rooms()
    return api_response(data=rooms, total=len(rooms))


@rooms_api_bp.route("/<int:room_id>", methods=["GET"])
@require_jwt
def get_room(room_id):
    room = RoomModel.find_by_id(room_id)
    if not room:
        return api_response(message="Room not found", status=404)
    return api_response(data=room)


@rooms_api_bp.route("", methods=["POST"])
@require_jwt
@require_roles("admin")
def create_room():
    d = request.get_json(silent=True) or {}
    required = ["room_no", "block", "floor", "capacity"]
    for f in required:
        if not d.get(f):
            return api_response(message=f"{f} is required", status=400)
    try:
        RoomService.add_room(
            d["room_no"].strip().upper(),
            d["block"].strip().upper(),
            int(d["floor"]),
            int(d["capacity"]),
            d.get("room_type", "double"),
        )
        return api_response(message="Room created", status=201)
    except Exception as e:
        return api_response(message=str(e), status=409)


@rooms_api_bp.route("/<int:room_id>", methods=["DELETE"])
@require_jwt
@require_roles("admin")
def delete_room(room_id):
    try:
        RoomService.delete_room(room_id)
        return api_response(message=f"Room {room_id} deleted")
    except Exception as e:
        return api_response(message=str(e), status=400)


@rooms_api_bp.route("/assign", methods=["POST"])
@require_jwt
@require_roles("admin", "warden")
def assign_room():
    d = request.get_json(silent=True) or {}
    student_id = d.get("student_id")
    room_id    = d.get("room_id")
    if not student_id or not room_id:
        return api_response(message="student_id and room_id required", status=400)
    try:
        RoomService.allocate_room(int(student_id), int(room_id))
        return api_response(message="Room assigned successfully")
    except Exception as e:
        return api_response(message=str(e), status=400)


@rooms_api_bp.route("/vacate", methods=["POST"])
@require_jwt
@require_roles("admin", "warden")
def vacate_room():
    d = request.get_json(silent=True) or {}
    student_id = d.get("student_id")
    if not student_id:
        return api_response(message="student_id required", status=400)
    try:
        RoomService.vacate_room(int(student_id))
        return api_response(message="Room vacated successfully")
    except Exception as e:
        return api_response(message=str(e), status=400)
