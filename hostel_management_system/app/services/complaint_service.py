from app.models.complaint_model import ComplaintModel


class ComplaintService:

    CATEGORIES = ["General", "Maintenance", "Cleanliness", "Food", "Security", "Other"]
    STATUSES   = ["pending", "in_progress", "resolved", "withdrawn", "deleted"]
    PRIORITIES = ["low", "medium", "high"]

    @staticmethod
    def submit(student_id: int, title: str, description: str,
               category: str, priority: str = "medium", image_url: str = None) -> int:
        if not title.strip():
            raise ValueError("Complaint title cannot be empty.")
        if priority not in ComplaintService.PRIORITIES:
            priority = "medium"
        return ComplaintModel.create(student_id, title, description, category, priority, image_url)

    @staticmethod
    def get_student_complaints(student_id: int):
        return ComplaintModel.get_by_student(student_id)

    @staticmethod
    def get_all_complaints(include_deleted: bool = False, timeframe: str = None):
        return ComplaintModel.get_all(include_deleted=include_deleted, timeframe=timeframe)

    @staticmethod
    def get_pending_complaints():
        return ComplaintModel.get_pending()

    @staticmethod
    def update_status(complaint_id: int, status: str, notes: str = ""):
        if status not in ComplaintService.STATUSES:
            raise ValueError(f"Invalid status: {status}")
        ComplaintModel.update_status(complaint_id, status, notes)
        # Trigger notification to student
        try:
            from app.services.notification_service import NotificationService
            complaint = ComplaintModel.find_by_id(complaint_id)
            if complaint:
                student_id = complaint["student_id"]
                label_map = {
                    "in_progress": ("Complaint In Progress", "Your complaint is now being reviewed.", "info"),
                    "resolved":    ("Complaint Resolved",    "Your complaint has been resolved. ✓",    "success"),
                    "withdrawn":   ("Complaint Withdrawn",   "Your complaint has been withdrawn.",      "warning"),
                    "deleted":     ("Complaint Removed",     "Your complaint was removed by admin.",    "error"),
                }
                if status in label_map:
                    title_msg, body, type_ = label_map[status]
                    NotificationService.notify_student(student_id, title_msg, body, type_)
        except Exception:
            pass  # Never crash the main flow due to notification failure

    @staticmethod
    def assign_priority(complaint_id: int, priority: str):
        if priority not in ComplaintService.PRIORITIES:
            raise ValueError(f"priority must be one of {ComplaintService.PRIORITIES}")
        ComplaintModel.update_priority(complaint_id, priority)

    @staticmethod
    def withdraw(complaint_id: int, student_id: int) -> bool:
        return ComplaintModel.withdraw(complaint_id, student_id)

    @staticmethod
    def soft_delete(complaint_id: int):
        ComplaintModel.soft_delete(complaint_id)

    @staticmethod
    def edit(complaint_id: int, title: str, description: str):
        ComplaintModel.edit(complaint_id, title, description)
