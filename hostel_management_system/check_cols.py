from app.database.db_connection import db
db.connect()
cur = db.get_cursor()
cur.execute("SELECT column_name, data_type FROM information_schema.columns WHERE table_name='attendance' ORDER BY ordinal_position")
print("attendance:", [f"{dict(r)['column_name']}({dict(r)['data_type']})" for r in cur.fetchall()])
cur.execute("SELECT column_name FROM information_schema.columns WHERE table_name='attendance_qr_tokens' ORDER BY ordinal_position")
print("qr_tokens:", [dict(r)['column_name'] for r in cur.fetchall()])
