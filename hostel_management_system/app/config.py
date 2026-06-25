import os
from dotenv import load_dotenv

load_dotenv()

# ── Database ──────────────────────────────────────────────────────────────────
DB_CONFIG = {
    "host":     os.getenv("DB_HOST",     "localhost"),
    "database": os.getenv("DB_NAME",     "hostel_management"),
    "user":     os.getenv("DB_USER",     "postgres"),
    "password": os.getenv("DB_PASSWORD", ""),
    "port":     os.getenv("DB_PORT",     "5432"),
}

# ── App Info ──────────────────────────────────────────────────────────────────
APP_TITLE   = "Hostel Management System"
APP_VERSION = "2.0.0"

# ── Flask ─────────────────────────────────────────────────────────────────────
SECRET_KEY        = os.getenv("SECRET_KEY", "dev-secret-change-in-production")
DEBUG             = os.getenv("FLASK_DEBUG", "true").lower() == "true"
SESSION_PERMANENT = False

# ── JWT ───────────────────────────────────────────────────────────────────────
JWT_SECRET_KEY  = os.getenv("JWT_SECRET_KEY", SECRET_KEY)
JWT_EXPIRY_HOURS = int(os.getenv("JWT_EXPIRY_HOURS", "24"))
