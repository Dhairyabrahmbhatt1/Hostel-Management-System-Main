"""
Hostel Management System — Web Entry Point
Run: python -m app.main   (from inside hostel_management_system/)
"""
from app import create_app
from app.utils.logger import setup_logger

if __name__ == "__main__":
    setup_logger()
    application = create_app()
    application.run(host="0.0.0.0", port=5000, debug=True)
