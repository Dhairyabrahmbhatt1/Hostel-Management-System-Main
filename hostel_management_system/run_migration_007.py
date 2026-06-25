from app.database.db_connection import db

db.connect()
cur = db.get_cursor()

alter_statements = [
    "ALTER TABLE attendance ADD COLUMN IF NOT EXISTS check_in_time TIMESTAMP",
    "ALTER TABLE attendance ADD COLUMN IF NOT EXISTS check_out_time TIMESTAMP",
    "ALTER TABLE attendance ADD COLUMN IF NOT EXISTS method VARCHAR(20) NOT NULL DEFAULT 'manual'",
    "ALTER TABLE attendance ADD COLUMN IF NOT EXISTS remarks TEXT",
    "ALTER TABLE attendance ADD COLUMN IF NOT EXISTS marked_by INT",
    "ALTER TABLE attendance ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP",
    "ALTER TABLE attendance ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP",
    # Rename marked_at to be in sync (keep it as-is, just ensure created_at exists)
    # Add unique constraint if not exists
]

for stmt in alter_statements:
    try:
        cur.execute(stmt)
        db.commit()
        print(f"OK: {stmt[:60]}")
    except Exception as e:
        db.rollback()
        print(f"SKIP ({e}): {stmt[:60]}")

# Try to add unique constraint
try:
    cur.execute("ALTER TABLE attendance ADD CONSTRAINT attendance_student_date_unique UNIQUE (student_id, date)")
    db.commit()
    print("OK: unique constraint added")
except Exception as e:
    db.rollback()
    print(f"SKIP unique constraint: {e}")

# Rename attendance_id -> id alias doesn't matter since we query by alias
print("Done. Final columns:")
cur.execute("SELECT column_name, data_type FROM information_schema.columns WHERE table_name='attendance' ORDER BY ordinal_position")
print([f"{dict(r)['column_name']}({dict(r)['data_type']})" for r in cur.fetchall()])
