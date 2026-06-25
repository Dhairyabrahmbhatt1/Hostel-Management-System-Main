from flask import Blueprint, render_template, request, redirect, session
from app.services.auth_service import AuthService
from app.utils.validators import validate_login

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/")
def index():
    if "user" in session:
        return redirect(f"/{session['user']['role']}/dashboard")
    return redirect("/login")


@auth_bp.route("/login", methods=["GET", "POST"])
def login():
    if "user" in session:
        return redirect(f"/{session['user']['role']}/dashboard")

    error = None
    if request.method == "POST":
        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")
        
        error = validate_login(username, password)
        if error:
            return render_template("auth/login.html", error=error)
            
        try:
            user = AuthService.login(username, password)
            if user:
                session["user"] = user
                return redirect(f"/{user['role']}/dashboard")
            else:
                error = "Invalid credentials"
        except Exception as e:
            error = f"Connection error: {e}"

    return render_template("auth/login.html", error=error)


@auth_bp.route("/logout")
def logout():
    from flask import session, redirect
    session.clear()
    return redirect("/login")
