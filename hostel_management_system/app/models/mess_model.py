from app.database.db_connection import db


class MessModel:

    # ── Weekly menu (legacy keep working) ────────────────────────────────
    @staticmethod
    def get_menu():
        return db.execute("SELECT * FROM mess_menu ORDER BY day_of_week")

    @staticmethod
    def update_menu(day: str, meal_type: str, items: str):
        db.execute_write(
            """INSERT INTO mess_menu (day_of_week, meal_type, items)
               VALUES (%s, %s, %s)
               ON CONFLICT (day_of_week, meal_type)
               DO UPDATE SET items = EXCLUDED.items, updated_at = CURRENT_TIMESTAMP""",
            (day, meal_type, items)
        )

    # ── Daily menu (date-based) ───────────────────────────────────────────
    @staticmethod
    def get_daily_menu(date: str):
        return db.execute_one(
            "SELECT * FROM mess_daily_menu WHERE date = %s",
            (date,)
        )

    @staticmethod
    def upsert_daily(date: str, breakfast: str = None, lunch: str = None,
                     dinner: str = None, image_url: str = None, created_by: int = None):
        db.execute_write(
            """INSERT INTO mess_daily_menu (date, breakfast, lunch, dinner, image_url, created_by)
               VALUES (%s, %s, %s, %s, %s, %s)
               ON CONFLICT (date) DO UPDATE
               SET breakfast  = COALESCE(EXCLUDED.breakfast,  mess_daily_menu.breakfast),
                   lunch      = COALESCE(EXCLUDED.lunch,      mess_daily_menu.lunch),
                   dinner     = COALESCE(EXCLUDED.dinner,     mess_daily_menu.dinner),
                   image_url  = COALESCE(EXCLUDED.image_url,  mess_daily_menu.image_url),
                   updated_at = CURRENT_TIMESTAMP""",
            (date, breakfast, lunch, dinner, image_url, created_by)
        )

    @staticmethod
    def get_upcoming_menu(days: int = 7):
        return db.execute(
            """SELECT * FROM mess_daily_menu
               WHERE date >= CURRENT_DATE AND date < CURRENT_DATE + %s
               ORDER BY date""",
            (days,)
        )

    # ── Mess Off ─────────────────────────────────────────────────────────
    @staticmethod
    def mark_mess_off(student_id: int, date: str):
        db.execute_write(
            """INSERT INTO mess_off (student_id, date)
               VALUES (%s, %s) ON CONFLICT DO NOTHING""",
            (student_id, date)
        )

    @staticmethod
    def unmark_mess_off(student_id: int, date: str):
        db.execute_write(
            "DELETE FROM mess_off WHERE student_id = %s AND date = %s",
            (student_id, date)
        )

    @staticmethod
    def get_mess_off_status(student_id: int, date: str) -> bool:
        row = db.execute_one(
            "SELECT mess_off_id FROM mess_off WHERE student_id = %s AND date = %s",
            (student_id, date)
        )
        return row is not None

    @staticmethod
    def get_mess_off_by_date(date: str):
        """Admin/warden: see which students opted out on a date."""
        return db.execute(
            """SELECT m.student_id, s.name, s.roll_no, r.room_no, r.block
               FROM mess_off m
               JOIN students s ON m.student_id = s.student_id
               LEFT JOIN rooms r ON s.room_id = r.room_id
               WHERE m.date = %s ORDER BY s.name""",
            (date,)
        )
