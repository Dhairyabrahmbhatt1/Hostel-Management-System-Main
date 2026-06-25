from functools import wraps
from flask import session, redirect

def login_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        if "user" not in session:
            return redirect("/login")
        return f(*args, **kwargs)
    return wrapper

def role_required(role):
    def decorator(f):
        @wraps(f)
        def wrapper(*args, **kwargs):
            from flask import session, redirect
            if "user" not in session or session["user"]["role"] != role:
                return redirect("/login")
            return f(*args, **kwargs)
        return wrapper
    return decorator
