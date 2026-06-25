import psycopg2
from psycopg2.extras import RealDictCursor
from app.config import DB_CONFIG
from app.exceptions.db_exceptions import DatabaseConnectionError, QueryError
import logging

logger = logging.getLogger(__name__)


class DatabaseConnection:
    """Singleton database connection manager."""

    _instance   = None
    _connection = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    # ── Connection ────────────────────────────────────────────────────────────
    def connect(self):
        try:
            self._connection = psycopg2.connect(**DB_CONFIG)
            self._connection.autocommit = False
            logger.info("Database connected")
        except psycopg2.Error as e:
            raise DatabaseConnectionError(f"Cannot connect to DB: {e}")

    def get_connection(self):
        if self._connection is None or self._connection.closed:
            self.connect()
        return self._connection

    def get_cursor(self):
        return self.get_connection().cursor(cursor_factory=RealDictCursor)

    # ── Transactions ──────────────────────────────────────────────────────────
    def commit(self):
        self.get_connection().commit()

    def rollback(self):
        self.get_connection().rollback()

    def close(self):
        if self._connection and not self._connection.closed:
            self._connection.close()
            logger.info("Database connection closed")

    # ── Helpers ───────────────────────────────────────────────────────────────
    def execute(self, query: str, params=None) -> list:
        """Execute a SELECT query and return all rows as dicts."""
        try:
            cur = self.get_cursor()
            cur.execute(query, params)
            return [dict(row) for row in cur.fetchall()]
        except psycopg2.Error as e:
            self.rollback()
            raise QueryError(f"Query failed: {e}")

    def execute_one(self, query: str, params=None):
        """Execute a query and return a single row as dict (or None)."""
        try:
            cur = self.get_cursor()
            cur.execute(query, params)
            row = cur.fetchone()
            return dict(row) if row else None
        except psycopg2.Error as e:
            self.rollback()
            raise QueryError(f"Query failed: {e}")

    def execute_write(self, query: str, params=None):
        """Execute INSERT / UPDATE / DELETE and commit."""
        try:
            cur = self.get_cursor()
            cur.execute(query, params)
            self.commit()
            # Return last inserted id if available
            try:
                return cur.fetchone()
            except Exception:
                return None
        except psycopg2.Error as e:
            self.rollback()
            raise QueryError(f"Write query failed: {e}")


# Global singleton instance
db = DatabaseConnection()
