from app.models.room_change_model import RoomChangeModel
from app.services.room_service import RoomService
from app.services.notification_service import NotificationService
from app.database.db_connection import db


class RoomChangeService:

    @staticmethod
    def request_change(student_id: int, current_room_id: int,
                       requested_room_id: int, reason: str) -> int:
        if not reason or not reason.strip():
            raise ValueError("Reason is required.")
        # Check for existing pending request
        existing = db.execute_one(
            """SELECT request_id FROM room_change_requests
               WHERE student_id = %s AND status = 'pending'""",
            (student_id,)
        )
        if existing:
            raise ValueError("You already have a pending room change request.")
        return RoomChangeModel.create(student_id, current_room_id, requested_room_id, reason)

    @staticmethod
    def get_student_requests(student_id: int):
        return RoomChangeModel.get_by_student(student_id)

    @staticmethod
    def get_all_requests():
        return RoomChangeModel.get_all()

    @staticmethod
    def review(request_id: int, status: str, reviewer_user_id: int,
               notes: str = None):
        if status not in ('approved', 'rejected'):
            raise ValueError("Status must be 'approved' or 'rejected'.")

        req = RoomChangeModel.find_by_id(request_id)
        if not req:
            raise ValueError("Request not found.")
        req = dict(req)

        if req["status"] != "pending":
            raise ValueError("Only pending requests can be reviewed.")

        RoomChangeModel.review(request_id, status, reviewer_user_id, notes)

        # On approval, perform actual room transfer
        if status == "approved":
            student_id = req["student_id"]
            new_room_id = req.get("requested_room_id")

            # Vacate current room and assign new one
            if req.get("current_room_id"):
                from app.models.student_model import StudentModel
                StudentModel.vacate_room(student_id)

            if new_room_id:
                from app.models.student_model import StudentModel
                StudentModel.assign_room(student_id, new_room_id)

        # Notify student
        label = "approved" if status == "approved" else "rejected"
        title  = f"Room Change Request {label.title()}"
        body   = (
            f"Your room change request has been {label}."
            + (f" Note: {notes}" if notes else "")
        )
        type_  = "success" if status == "approved" else "error"
        NotificationService.notify_student(req["student_id"], title, body, type_)

        return {"status": status, "request_id": request_id}
