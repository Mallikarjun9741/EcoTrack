
import sqlite3
from pathlib import Path

DB_NAME = Path(__file__).parent / "ecotrack.db"


def get_connection():

    conn = sqlite3.connect(DB_NAME)

    conn.row_factory = sqlite3.Row

    return conn


def create_table():

    conn = get_connection()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS reports (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            location TEXT NOT NULL,
            latitude TEXT,
            longitude TEXT,
            category TEXT NOT NULL,
            description TEXT NOT NULL,
            photo TEXT,
            status TEXT DEFAULT 'Pending',
            date TEXT NOT NULL
        )
    """)

    conn.commit()

    conn.close()
