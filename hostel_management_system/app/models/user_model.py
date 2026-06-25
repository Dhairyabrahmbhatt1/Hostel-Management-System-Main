from app.database.db_connection import db
from app.utils.auth_utils import hash_password


class UserModel:

    @staticmethod
    def find_by_username(username: str):
        return db.execute_one(
            "SELECT id, username, password, role, is_active FROM users WHERE username = %s",
            (username,)
        )

    @staticmethod
    def find_by_id(user_id: int):
        return db.execute_one(
            "SELECT id, username, role, is_active FROM users WHERE id = %s",
            (user_id,)
        )

    @staticmethod
    def create(username: str, password: str, role: str) -> int:
        row = db.execute_write(
            """INSERT INTO users (username, password, role)
               VALUES (%s, %s, %s) RETURNING id""",
            (username, password, role)
        )
        return dict(row)["id"] if row else None

    @staticmethod
    def get_all():
        return db.execute(
            """SELECT id, username, role, is_active,
                      last_login, created_at
               FROM users ORDER BY id"""
        )

    @staticmethod
    def deactivate(user_id: int):
        db.execute_write(
            "UPDATE users SET is_active = FALSE WHERE id = %s", (user_id,)
        )

    @staticmethod
    def delete(user_id: int):
        db.execute_write("DELETE FROM users WHERE id = %s", (user_id,))

    @staticmethod
    def update_password(user_id: int, hashed_password: str):
        db.execute_write(
            "UPDATE users SET password = %s WHERE id = %s",
            (hashed_password, user_id)
        )

    @staticmethod
    def store_otp(user_id: int, otp_code: str):
        # invalidate all old pending OTPs
        db.execute_write(
            "UPDATE password_resets SET is_used = TRUE WHERE user_id = %s",
            (user_id,)
        )
        db.execute_write(
            "INSERT INTO password_resets (user_id, otp_code, expires_at) VALUES (%s, %s, CURRENT_TIMESTAMP + INTERVAL '15 minutes')",
            (user_id, otp_code)
        )

    @staticmethod
    def get_valid_otp(user_id: int, otp_code: str):
        return db.execute_one(
            """SELECT * FROM password_resets 
               WHERE user_id = %s AND otp_code = %s AND is_used = FALSE AND expires_at > CURRENT_TIMESTAMP""",
            (user_id, otp_code)
        )

    @staticmethod
    def mark_otp_used(reset_id: int):
        db.execute_write(
            "UPDATE password_resets SET is_used = TRUE WHERE id = %s",
            (reset_id,)
        )

