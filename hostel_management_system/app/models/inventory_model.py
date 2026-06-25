from app.database.db_connection import db


class InventoryModel:

    @staticmethod
    def get_all():
        return db.execute(
            """SELECT *, 
                 CASE WHEN total_quantity <= low_stock_threshold THEN TRUE ELSE FALSE END AS is_low_stock
               FROM inventory_assets
               ORDER BY category, name"""
        )

    @staticmethod
    def get_by_id(asset_id: int):
        return db.execute_one(
            "SELECT * FROM inventory_assets WHERE asset_id = %s", (asset_id,)
        )

    @staticmethod
    def get_low_stock():
        return db.execute(
            """SELECT * FROM inventory_assets
               WHERE total_quantity <= low_stock_threshold
               ORDER BY total_quantity ASC"""
        )

    @staticmethod
    def create(name: str, category: str, quantity: int,
               status: str = 'available', threshold: int = 10) -> int:
        row = db.execute_write(
            """INSERT INTO inventory_assets
                 (name, category, total_quantity, maintenance_quantity, status, low_stock_threshold)
               VALUES (%s, %s, %s, 0, %s, %s)
               RETURNING asset_id""",
            (name, category, quantity, status, threshold)
        )
        return dict(row)["asset_id"] if row else None

    @staticmethod
    def update_asset(asset_id: int, total: int, maintenance: int):
        db.execute_write(
            """UPDATE inventory_assets
               SET total_quantity = %s, maintenance_quantity = %s,
                   updated_at = CURRENT_TIMESTAMP
               WHERE asset_id = %s""",
            (total, maintenance, asset_id)
        )

    @staticmethod
    def update_status(asset_id: int, status: str):
        db.execute_write(
            """UPDATE inventory_assets
               SET status = %s, updated_at = CURRENT_TIMESTAMP
               WHERE asset_id = %s""",
            (status, asset_id)
        )

    @staticmethod
    def delete(asset_id: int):
        db.execute_write(
            "DELETE FROM inventory_assets WHERE asset_id = %s", (asset_id,)
        )
