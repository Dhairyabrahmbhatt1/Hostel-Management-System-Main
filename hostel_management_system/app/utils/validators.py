import re


def is_valid_email(email: str) -> bool:
    return bool(re.match(r"^[\w.+-]+@[\w-]+\.[a-zA-Z]{2,}$", email))


def is_valid_phone(phone: str) -> bool:
    return bool(re.match(r"^\+?[0-9]{7,15}$", phone))


def is_valid_roll_no(roll: str) -> bool:
    return bool(re.match(r"^[A-Z0-9]{4,15}$", roll.upper()))


def is_strong_password(pw: str) -> tuple[bool, str]:
    if len(pw) < 8:
        return False, "Password must be at least 8 characters."
    if not re.search(r"[A-Z]", pw):
        return False, "Password must contain an uppercase letter."
    if not re.search(r"[0-9]", pw):
        return False, "Password must contain a digit."
    if not re.search(r"[^A-Za-z0-9]", pw):
        return False, "Password must contain a special character."
    return True, "OK"

def validate_login(username, password):
    if not username or not password:
        return "All fields are required"
    return None
