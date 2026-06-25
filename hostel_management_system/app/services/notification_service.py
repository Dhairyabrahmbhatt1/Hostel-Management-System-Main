from app.models.notification_model import NotificationModel
from app.database.db_connection import db


class NotificationService:

    @staticmethod
    def notify(user_id: int, title: str, message: str, type_: str = 'info') -> int:
        return NotificationModel.create(user_id, title, message, type_)

    @staticmethod
    def notify_student(student_id: int, title: str, message: str, type_: str = 'info'):
        """Resolve student_id → user_id, then create notification."""
        try:
            row = db.execute_one(
                "SELECT user_id FROM students WHERE student_id = %s", (student_id,)
            )
            if row:
                user_id = dict(row)["user_id"]
                NotificationModel.create(user_id, title, message, type_)
        except Exception:
            pass  # Never crash caller

    @staticmethod
    def get_user_notifications(user_id: int, limit: int = 30):
        return NotificationModel.get_by_user(user_id, limit)

    @staticmethod
    def get_unread_count(user_id: int) -> int:
        return NotificationModel.get_unread_count(user_id)

    @staticmethod
    def mark_read(notification_id: int, user_id: int):
        NotificationModel.mark_read(notification_id, user_id)

    @staticmethod
    def mark_all_read(user_id: int):
        NotificationModel.mark_all_read(user_id)
