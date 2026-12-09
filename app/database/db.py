
import sqlite3
import pandas as pd
from pathlib import Path


# Main AtmoSync project directory
PROJECT_ROOT = Path(__file__).resolve().parents[2]

# SQLite database location
DB_PATH = PROJECT_ROOT / "atmosync.db"


def create_database():
    """Create all AtmoSync database tables."""

    connection = sqlite3.connect(DB_PATH)

    try:
        cursor = connection.cursor()

        # Current and forecast weather records
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS weather_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                city TEXT NOT NULL,
                state TEXT,
                region TEXT,
                latitude REAL,
                longitude REAL,
                timestamp TEXT NOT NULL,
                temperature_c REAL,
                humidity_percent REAL,
                wind_speed_kmh REAL,
                precipitation_mm REAL,
                cloud_cover_percent REAL,
                fetched_at_utc TEXT,
                source_type TEXT NOT NULL,
                UNIQUE(city, timestamp, source_type)
            )
        """)

        # Historical weather records
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS historical_weather (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                city TEXT NOT NULL,
                state TEXT,
                region TEXT,
                latitude REAL,
                longitude REAL,
                date TEXT NOT NULL,
                temperature_mean_c REAL,
                temperature_max_c REAL,
                temperature_min_c REAL,
                humidity_mean_percent REAL,
                humidity_max_percent REAL,
                humidity_min_percent REAL,
                precipitation_sum_mm REAL,
                wind_speed_max_kmh REAL,
                cloud_cover_mean_percent REAL,
                source_model TEXT NOT NULL,
                fetched_at_utc TEXT,
                UNIQUE(city, date, source_model)
            )
        """)

        connection.commit()

        print("AtmoSync database initialized successfully!")
        print("Current weather table: Ready")
        print("Historical weather table: Ready")

    finally:
        connection.close()


def save_to_database(hourly_df, current_df):
    """Save current and hourly weather records."""

    connection = sqlite3.connect(DB_PATH)

    try:
        all_data = pd.concat(
            [hourly_df, current_df],
            ignore_index=True
        )

        columns = [
            "city", "state", "region", "latitude", "longitude",
            "timestamp", "temperature_c", "humidity_percent",
            "wind_speed_kmh", "precipitation_mm",
            "cloud_cover_percent", "fetched_at_utc", "source_type"
        ]

        records = [
            tuple(
                None if pd.isna(value) else value
                for value in row
            )
            for row in all_data[columns].itertuples(
                index=False,
                name=None
            )
        ]

        cursor = connection.cursor()

        placeholders = ", ".join(["?"] * len(columns))

        cursor.executemany(
            f"""
            INSERT OR IGNORE INTO weather_records
            ({", ".join(columns)})
            VALUES ({placeholders})
            """,
            records
        )

        inserted = max(cursor.rowcount, 0)

        connection.commit()

        print("Weather database insertion completed!")
        print("New records inserted:", inserted)

        return inserted

    finally:
        connection.close()


def check_database():
    """Display database record statistics."""

    connection = sqlite3.connect(DB_PATH)

    try:
        cursor = connection.cursor()

        cursor.execute(
            "SELECT COUNT(*) FROM weather_records"
        )
        current_records = cursor.fetchone()[0]

        cursor.execute(
            "SELECT COUNT(DISTINCT city) FROM weather_records"
        )
        current_cities = cursor.fetchone()[0]

        cursor.execute(
            "SELECT COUNT(*) FROM historical_weather"
        )
        historical_records = cursor.fetchone()[0]

        cursor.execute(
            "SELECT COUNT(DISTINCT city) FROM historical_weather"
        )
        historical_cities = cursor.fetchone()[0]

        print("\n========== DATABASE REPORT ==========")
        print("Current weather records:", current_records)
        print("Cities with current data:", current_cities)
        print("Historical weather records:", historical_records)
        print("Cities with historical data:", historical_cities)
        print("=====================================")

    finally:
        connection.close()


if __name__ == "__main__":

    create_database()
    check_database()
