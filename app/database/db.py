
import sqlite3
import pandas as pd
from pathlib import Path


# Find the main AtmoSync folder
PROJECT_ROOT = Path(__file__).resolve().parents[2]

# Define the database location
DB_PATH = PROJECT_ROOT / "atmosync.db"


def create_database():

    # Connect to SQLite database
    connection = sqlite3.connect(DB_PATH)

    cursor = connection.cursor()

    # Create weather records table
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

    connection.commit()
    connection.close()

    print("Database and table created successfully!")


def save_to_database(hourly_df, current_df):

    # Connect to database
    connection = sqlite3.connect(DB_PATH)

    # Combine current and hourly records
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

    # Convert missing Pandas values to Python None
    records = [
        tuple(
            None if pd.isna(value) else value
            for value in row
        )
        for row in all_data[columns].itertuples(
            index=False, name=None
        )
    ]

    cursor = connection.cursor()

    placeholders = ", ".join(["?"] * len(columns))

    # Ignore duplicate records
    cursor.executemany(
        f"""
        INSERT OR IGNORE INTO weather_records
        ({", ".join(columns)})
        VALUES ({placeholders})
        """,
        records
    )

    connection.commit()

    inserted = cursor.rowcount

        # Create historical weather records table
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

    connection.close()

    print("Database insertion completed!")
    print("New records inserted:", inserted)


def check_database():

    connection = sqlite3.connect(DB_PATH)

    cursor = connection.cursor()

    cursor.execute(
        "SELECT COUNT(*) FROM weather_records"
    )

    total_records = cursor.fetchone()[0]

    cursor.execute(
        "SELECT COUNT(DISTINCT city) FROM weather_records"
    )

    total_cities = cursor.fetchone()[0]

    connection.close()

    print("\nDatabase verification:")
    print("Total records:", total_records)
    print("Total cities:", total_cities)


if __name__ == "__main__":

    create_database()
    check_database()
