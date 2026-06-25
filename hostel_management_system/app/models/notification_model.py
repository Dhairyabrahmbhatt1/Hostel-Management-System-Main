from app.database.db_connection import db


class NotificationModel:

    @staticmethod
    def create(user_id: int, title: str, message: str, type_: str = 'info') -> int:
        row = db.execute_write(
            """INSERT INTO notifications (user_id, title, message, type)
               VALUES (%s, %s, %s, %s) RETURNING notification_id""",
            (user_id, title, message, type_)
        )
        return dict(row)["notification_id"] if row else None

    @staticmethod
    def get_by_user(user_id: int, limit: int = 30):
        return db.execute(
            """SELECT notification_id as id, user_id, title, message, type,
                      is_read, created_at
               FROM notifications
               WHERE user_id = %s
               ORDER BY is_read ASC, created_at DESC
               LIMIT %s""",
            (user_id, limit)
        )

    @staticmethod
    def get_unread_count(user_id: int) -> int:
        row = db.execute_one(
            "SELECT COUNT(*) as cnt FROM notifications WHERE user_id = %s AND is_read = FALSE",
            (user_id,)
        )
        return int(dict(row)["cnt"]) if row else 0

    @staticmethod
    def mark_read(notification_id: int, user_id: int):
        db.execute_write(
            """UPDATE notifications SET is_read = TRUE
               WHERE notification_id = %s AND user_id = %s""",
            (notification_id, user_id)
        )

    @staticmethod
    def mark_all_read(user_id: int):
        db.execute_write(
            "UPDATE notifications SET is_read = TRUE WHERE user_id = %s",
            (user_id,)
        )
