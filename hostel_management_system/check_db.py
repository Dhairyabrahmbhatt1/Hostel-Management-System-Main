from app.database.db_connection import db

cols = db.execute("SELECT column_name FROM information_schema.columns WHERE table_name = 'users'")
print("Columns in users:", [c['column_name'] for c in cols])
