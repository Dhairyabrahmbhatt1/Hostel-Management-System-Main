from app.database.db_connection import db


class RoomChangeModel:

    @staticmethod
    def create(student_id: int, current_room_id: int,
               requested_room_id: int, reason: str) -> int:
        row = db.execute_write(
            """INSERT INTO room_change_requests
                 (student_id, current_room_id, requested_room_id, reason)
               VALUES (%s, %s, %s, %s) RETURNING request_id""",
            (student_id, current_room_id, requested_room_id, reason)
        )
        return dict(row)["request_id"] if row else None

    @staticmethod
    def get_by_student(student_id: int):
        return db.execute(
            """SELECT r.request_id, r.student_id, r.reason, r.status,
                      r.review_notes, r.created_at,
                      cr.room_no  AS current_room_no,  cr.block  AS current_block,
                      rr.room_no  AS requested_room_no, rr.block AS requested_block
               FROM room_change_requests r
               LEFT JOIN rooms cr ON r.current_room_id   = cr.room_id
               LEFT JOIN rooms rr ON r.requested_room_id = rr.room_id
               WHERE r.student_id = %s
               ORDER BY r.created_at DESC""",
            (student_id,)
        )

    @staticmethod
    def get_all():
        return db.execute(
            """SELECT r.request_id, r.student_id, r.reason, r.status,
                      r.review_notes, r.created_at, r.updated_at,
                      s.name AS student_name, s.roll_no,
                      cr.room_no  AS current_room_no,  cr.block  AS current_block,
                      rr.room_no  AS requested_room_no, rr.block AS requested_block
               FROM room_change_requests r
               JOIN students s ON r.student_id = s.student_id
               LEFT JOIN rooms cr ON r.current_room_id   = cr.room_id
               LEFT JOIN rooms rr ON r.requested_room_id = rr.room_id
               ORDER BY
                 CASE r.status WHEN 'pending' THEN 1 ELSE 2 END,
                 r.created_at DESC"""
        )

    @staticmethod
    def find_by_id(request_id: int):
        return db.execute_one(
            """SELECT r.*, s.name AS student_name,
                      cr.room_no AS current_room_no,
                      rr.room_no AS requested_room_no
               FROM room_change_requests r
               JOIN students s ON r.student_id = s.student_id
               LEFT JOIN rooms cr ON r.current_room_id   = cr.room_id
               LEFT JOIN rooms rr ON r.requested_room_id = rr.room_id
               WHERE r.request_id = %s""",
            (request_id,)
        )

    @staticmethod
    def review(request_id: int, status: str, reviewed_by: int, notes: str = None):
        db.execute_write(
            """UPDATE room_change_requests
               SET status = %s, reviewed_by = %s, review_notes = %s,
                   updated_at = CURRENT_TIMESTAMP
               WHERE request_id = %s""",
            (status, reviewed_by, notes, request_id)
        )
