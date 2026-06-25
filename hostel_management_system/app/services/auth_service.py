from app.models.user_model import UserModel
from app.utils.auth_utils import hash_password, check_password

class AuthService:

    @staticmethod
    def login(username, password):
        user = UserModel.find_by_username(username)
        if user and check_password(password, user["password"]):
            return user
        return None

    @staticmethod
    def create_user(username: str, password: str, role: str) -> int:
        existing = UserModel.find_by_username(username)
        if existing:
            raise ValueError(f"Username '{username}' already exists.")
        hashed = hash_password(password)
        return UserModel.create(username, hashed, role)

    @staticmethod
    def change_password(user_id: int, current_password: str, new_password: str):
        user = UserModel.find_by_id(user_id)
        if not user:
            raise ValueError("User not found.")
        # We need the hashed password from the DB, but find_by_id doesn't return it!
        # Let's fetch it explicitly using find_by_username
        user_full = UserModel.find_by_username(user["username"])
        if not check_password(current_password, user_full["password"]):
            raise ValueError("Incorrect current password.")
        hashed_new = hash_password(new_password)
        UserModel.update_password(user_id, hashed_new)

    @staticmethod
    def generate_otp():
        import random
        return str(random.randint(100000, 999999))

    @staticmethod
    def request_otp(username: str):
        user = UserModel.find_by_username(username)
        if not user:
            raise ValueError("Username not found")
        
        otp = AuthService.generate_otp()
        UserModel.store_otp(user["id"], otp)
        
        contact_info = "registered contact"
        if user["role"] == "student":
            from app.models.student_model import StudentModel
            student = StudentModel.find_by_user_id(user["id"])
            if student and student.get("email"):
                contact_info = student["email"]
            elif student and student.get("phone"):
                contact_info = student["phone"]
                
        # Simulate send
        print(f"\n========== SYSTEM MESSAGE ==========\n[{username}] PASSWORD RESET OTP: {otp}\n====================================\n")
        
        # Mask contact for privacy in frontend
        masked = contact_info[:3] + "****" + contact_info[-3:] if len(contact_info) > 6 else contact_info
        return {"masked_contact": masked}

    @staticmethod
    def verify_otp(username: str, otp_code: str):
        user = UserModel.find_by_username(username)
        if not user:
            raise ValueError("Username not found")
            
        record = UserModel.get_valid_otp(user["id"], otp_code)
        if not record:
            raise ValueError("Invalid or expired OTP")
        return {"valid": True}

    @staticmethod
    def reset_password_with_otp(username: str, otp_code: str, new_password: str):
        user = UserModel.find_by_username(username)
        if not user:
            raise ValueError("Username not found")
            
        record = UserModel.get_valid_otp(user["id"], otp_code)
        if not record:
            raise ValueError("Invalid or expired OTP")
            
        UserModel.mark_otp_used(record["id"])
        
        # Avoid circular imports for hash_password if it's already at top level
        from app.utils.auth_utils import hash_password
        hashed_new = hash_password(new_password)
        UserModel.update_password(user["id"], hashed_new)
        return True

