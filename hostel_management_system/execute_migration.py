from app.database.db_connection import db

with open('app/database/migrations/005_saas_upgrade.sql', 'r') as f:
    sql = f.read()

try:
    with db.get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(sql)
        conn.commit()
    print("Migration successful")
except Exception as e:
    print(f"Error: {e}")
