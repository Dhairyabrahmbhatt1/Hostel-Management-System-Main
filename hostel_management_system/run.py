"""
Convenience top-level runner.
Usage:  python run.py
"""
from app import create_app
from app.utils.logger import setup_logger

setup_logger()
app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
