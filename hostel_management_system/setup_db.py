from app.database.db_connection import db

migration_files = [
    "app/database/migrations/001_init.sql",
    "app/database/migrations/003_extended_schema.sql",
    "app/database/migrations/004_advanced_modules.sql",
    "app/database/migrations/005_saas_upgrade.sql",
    "app/database/migrations/006_password_resets.sql",
    "app/database/migrations/007_attendance_module.sql",
    "app/database/migrations/alter.sql",
    "app/database/migrations/alter_rooms.sql",
]

for file in migration_files:
    print(f"Running {file} ...")
    try:
        with open(file, "r") as f:
            sql = f.read()
        with db.get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(sql)
            conn.commit()
        print(f"  ✅ Success: {file}")
    except Exception as e:
        print(f"  ⚠️ Error in {file}: {e}")

print("Done.")