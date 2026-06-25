from app.database.db_connection import db

sql = """
ALTER TABLE payments ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
"""

try:
    with db.get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(sql)
        conn.commit()
    print("Column added successfully")
except Exception as e:
    print(f"Error: {e}")
