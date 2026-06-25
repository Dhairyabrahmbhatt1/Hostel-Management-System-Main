from enum import Enum


class Role(str, Enum):
    STUDENT = "student"
    WARDEN  = "warden"
    ADMIN   = "admin"


# Map each role → set of allowed actions
PERMISSIONS: dict[str, set[str]] = {
    Role.STUDENT: {
        "view_own_profile",
        "view_own_room",
        "submit_complaint",
        "view_own_complaints",
    },
    Role.WARDEN: {
        "view_all_students",
        "manage_room_allocation",
        "view_all_complaints",
        "update_complaint_status",
        "view_rooms",
    },
    Role.ADMIN: {
        # Inherits everything + admin-only actions
        "view_own_profile",
        "view_own_room",
        "submit_complaint",
        "view_own_complaints",
        "view_all_students",
        "manage_room_allocation",
        "view_all_complaints",
        "update_complaint_status",
        "view_rooms",
        "manage_users",
        "manage_rooms",
        "manage_wardens",
        "view_reports",
        "delete_records",
    },
}


def get_permissions(role: str) -> set[str]:
    return PERMISSIONS.get(role, set())
