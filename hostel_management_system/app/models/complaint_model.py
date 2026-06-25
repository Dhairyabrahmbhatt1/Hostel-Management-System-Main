from app.database.db_connection import db


class ComplaintModel:

    @staticmethod
    def get_by_student(student_id: int):
        return db.execute(
            """SELECT c.complaint_id as id, c.student_id, c.title, c.description,
                      c.category, c.status, c.priority, c.image_url,
                      c.created_at, c.updated_at, c.resolved_at, c.warden_notes
               FROM complaints c
               WHERE student_id = %s AND status != 'deleted'
               ORDER BY created_at DESC""",
            (student_id,)
        )

    @staticmethod
    def get_all(include_deleted: bool = False, timeframe: str = None):
        filters = []
        if not include_deleted:
            filters.append("c.status != 'deleted'")
            
        if timeframe == 'today':
            filters.append("c.created_at >= CURRENT_DATE")
        elif timeframe == '7d':
            filters.append("c.created_at >= CURRENT_DATE - INTERVAL '7 days'")
        elif timeframe == '30d':
            filters.append("c.created_at >= CURRENT_DATE - INTERVAL '30 days'")
            
        filter_clause = ""
        if filters:
            filter_clause = "WHERE " + " AND ".join(filters)

        return db.execute(
            f"""SELECT c.complaint_id as id, c.*, s.name AS student_name, s.roll_no
               FROM complaints c
               JOIN students s ON c.student_id = s.student_id
               {filter_clause}
               ORDER BY c.created_at DESC"""
        )

    @staticmethod
    def get_pending():
        return db.execute(
            """SELECT c.complaint_id as id, c.*, s.name AS student_name, s.roll_no
               FROM complaints c
               JOIN students s ON c.student_id = s.student_id
               WHERE c.status NOT IN ('resolved', 'withdrawn', 'deleted')
               ORDER BY
                 CASE c.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
                 c.created_at DESC"""
        )

    @staticmethod
    def find_by_id(complaint_id: int):
        return db.execute_one(
            """SELECT c.complaint_id as id, c.*, s.name AS student_name, s.roll_no
               FROM complaints c
               JOIN students s ON c.student_id = s.student_id
               WHERE c.complaint_id = %s""",
            (complaint_id,)
        )

    @staticmethod
    def create(student_id: int, title: str, description: str, category: str,
               priority: str = 'medium', image_url: str = None) -> int:
        row = db.execute_write(
            """INSERT INTO complaints (student_id, title, description, category, priority, image_url)
               VALUES (%s, %s, %s, %s, %s, %s) RETURNING complaint_id""",
            (student_id, title, description, category, priority, image_url)
        )
        return dict(row)["complaint_id"] if row else None

    @staticmethod
    def update_status(complaint_id: int, status: str, notes: str = None):
        resolved_clause = ", resolved_at = CURRENT_TIMESTAMP" if status == "resolved" else ""
        db.execute_write(
            f"""UPDATE complaints
                SET status = %s, warden_notes = %s {resolved_clause}
                WHERE complaint_id = %s""",
            (status, notes, complaint_id)
        )

    @staticmethod
    def update_priority(complaint_id: int, priority: str):
        db.execute_write(
            "UPDATE complaints SET priority = %s WHERE complaint_id = %s",
            (priority, complaint_id)
        )

    @staticmethod
    def edit(complaint_id: int, title: str, description: str):
        """Student edits a pending complaint."""
        db.execute_write(
            """UPDATE complaints SET title = %s, description = %s
               WHERE complaint_id = %s AND status = 'pending'""",
            (title, description, complaint_id)
        )

    @staticmethod
    def withdraw(complaint_id: int, student_id: int) -> bool:
        """Student withdraws their own pending complaint."""
        result = db.execute_write(
            """UPDATE complaints SET status = 'withdrawn'
               WHERE complaint_id = %s AND student_id = %s AND status = 'pending'
               RETURNING complaint_id""",
            (complaint_id, student_id)
        )
        return result is not None

    @staticmethod
    def soft_delete(complaint_id: int):
        """Admin-only soft delete."""
        db.execute_write(
            "UPDATE complaints SET status = 'deleted' WHERE complaint_id = %s",
            (complaint_id,)
        )

    @staticmethod
    def delete(complaint_id: int):
        db.execute_write("DELETE FROM complaints WHERE complaint_id = %s", (complaint_id,))
