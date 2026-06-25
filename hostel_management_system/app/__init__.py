import os
from flask import Flask
from flask_cors import CORS
from app import config


def create_app() -> Flask:
    app = Flask(__name__, template_folder="templates", static_folder="static")

    app.secret_key = config.SECRET_KEY
    app.config["SECRET_KEY"] = "supersecretkey"
    app.debug      = config.DEBUG
    app.config["SESSION_PERMANENT"] = config.SESSION_PERMANENT
    app.config["MAX_CONTENT_LENGTH"] = 16 * 1024 * 1024  # 16 MB upload limit

    # Ensure upload directories exist
    for sub in ("complaints", "mess"):
        os.makedirs(os.path.join(app.static_folder, "uploads", sub), exist_ok=True)

    # ── Existing web (session-based) blueprints ────────────────────────────────
    from app.routes.auth    import auth_bp
    from app.routes.student import student_bp
    from app.routes.warden  import warden_bp
    from app.routes.admin   import admin_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(student_bp, url_prefix="/student")
    app.register_blueprint(warden_bp,  url_prefix="/warden")
    app.register_blueprint(admin_bp,   url_prefix="/admin")

    # ── REST API blueprints (JWT-authenticated) ────────────────────────────────
    from app.api.auth_api        import auth_api_bp
    from app.api.users_api       import users_api_bp
    from app.api.students_api    import students_api_bp
    from app.api.rooms_api       import rooms_api_bp
    from app.api.complaints_api  import complaints_api_bp
    from app.api.payments_api    import payments_api_bp
    from app.api.dashboard_api   import dashboard_api_bp
    from app.api.leave_api       import leave_api_bp
    from app.api.inventory_api   import inventory_api_bp
    from app.api.visitor_api     import visitor_api_bp
    from app.api.mess_api        import mess_api_bp
    from app.api.reports_api     import reports_api_bp
    # ── New blueprints ──────────────────────────────────────────────────────────
    from app.api.room_change_api import room_change_api_bp
    from app.api.notification_api import notification_api_bp
    from app.api.export_api      import export_api_bp
    from app.api.attendance_api  import attendance_api_bp

    app.register_blueprint(auth_api_bp,        url_prefix="/api/auth")
    app.register_blueprint(users_api_bp,       url_prefix="/api/users")
    app.register_blueprint(students_api_bp,    url_prefix="/api/students")
    app.register_blueprint(rooms_api_bp,       url_prefix="/api/rooms")
    app.register_blueprint(complaints_api_bp,  url_prefix="/api/complaints")
    app.register_blueprint(payments_api_bp,    url_prefix="/api/payments")
    app.register_blueprint(dashboard_api_bp,   url_prefix="/api/dashboard")
    app.register_blueprint(leave_api_bp,       url_prefix="/api/leave")
    app.register_blueprint(inventory_api_bp,   url_prefix="/api/inventory")
    app.register_blueprint(visitor_api_bp,     url_prefix="/api/visitors")
    app.register_blueprint(mess_api_bp,        url_prefix="/api/mess")
    app.register_blueprint(reports_api_bp,     url_prefix="/api/reports")
    app.register_blueprint(room_change_api_bp, url_prefix="/api/room-requests")
    app.register_blueprint(notification_api_bp, url_prefix="/api/notifications")
    app.register_blueprint(export_api_bp,      url_prefix="/api/export")
    app.register_blueprint(attendance_api_bp,  url_prefix="/api/attendance")

    # Enable CORS for /api/* (SPA + mobile)
    CORS(app,
         resources={r"/api/*": {"origins": "*"}},
         supports_credentials=False,
         allow_headers=["Authorization", "Content-Type"],
         methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])

    return app
