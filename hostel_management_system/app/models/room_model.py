from app.database.db_connection import db


class RoomModel:

    @staticmethod
    def get_all():
        return db.execute(
            """SELECT room_id AS id, room_no, block, floor, capacity,
                      occupied_count AS occupied, room_type,
                      CASE WHEN occupied_count >= capacity THEN FALSE ELSE TRUE END AS is_available
               FROM rooms ORDER BY block, floor, room_no"""
        )

    @staticmethod
    def get_available():
        return db.execute(
            """SELECT room_id AS id, room_no, block, floor, capacity,
                      occupied_count AS occupied, room_type
               FROM rooms WHERE occupied_count < capacity ORDER BY block, floor"""
        )

    @staticmethod
    def find_by_id(room_id: int):
        return db.execute_one(
            """SELECT room_id AS id, room_no, block, floor, capacity,
                      occupied_count AS occupied, room_type
               FROM rooms WHERE room_id = %s""",
            (room_id,)
        )

    @staticmethod
    def create(room_no: str, block: str, floor: int,
               capacity: int, room_type: str) -> int:
        row = db.execute_write(
            """INSERT INTO rooms (room_no, block, floor, capacity, room_type)
               VALUES (%s, %s, %s, %s, %s) RETURNING room_id""",
            (room_no, block, floor, capacity, room_type)
        )
        return dict(row)["room_id"] if row else None

    @staticmethod
    def delete(room_id: int):
        db.execute_write("DELETE FROM rooms WHERE room_id = %s", (room_id,))

    @staticmethod
    def get_students_in_room(room_id: int):
        return db.execute(
            """SELECT student_id, name, roll_no FROM students WHERE room_id = %s""",
            (room_id,)
        )
