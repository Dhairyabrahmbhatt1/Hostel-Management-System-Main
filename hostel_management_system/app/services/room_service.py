from app.models.room_model import RoomModel
from app.models.student_model import StudentModel


class RoomService:

    @staticmethod
    def get_all_rooms():
        return RoomModel.get_all()

    @staticmethod
    def get_available_rooms():
        return RoomModel.get_available()

    @staticmethod
    def allocate_room(student_id: int, room_id: int):
        room = RoomModel.find_by_id(room_id)
        if not room:
            raise ValueError("Room not found.")
        if room["occupied"] >= room["capacity"]:
            raise ValueError("Room is already full.")
        student = StudentModel.find_by_id(student_id)
        if not student:
            raise ValueError("Student not found.")
        if student["room_id"]:
            raise ValueError("Student already has a room assigned. Vacate first.")
        StudentModel.assign_room(student_id, room_id)

    @staticmethod
    def vacate_room(student_id: int):
        student = StudentModel.find_by_id(student_id)
        if not student or not student["room_id"]:
            raise ValueError("Student has no room assigned.")
        StudentModel.vacate_room(student_id)

    @staticmethod
    def add_room(room_no: str, block: str, floor: int,
                 capacity: int, room_type: str):
        return RoomModel.create(room_no, block, floor, capacity, room_type)

    @staticmethod
    def delete_room(room_id: int):
        occupants = RoomModel.get_students_in_room(room_id)
        if occupants:
            raise ValueError("Cannot delete room with students assigned.")
        RoomModel.delete(room_id)
