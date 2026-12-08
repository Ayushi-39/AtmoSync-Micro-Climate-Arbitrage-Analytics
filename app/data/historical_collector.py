
import sqlite3
import time
from datetime import datetime, timezone

import pandas as pd
import requests

from app.database.db import DB_PATH, create_database
from app.data.cities import CITIES


# API configuration
API_URL = "https://archive-api.open-meteo.com/v1/archive"

START_DATE = "2020-01-01"
END_DATE = "2025-12-31"

SOURCE_MODEL = "era5"

REQUEST_TIMEOUT = 120
RETRY_LIMIT = 3
REQUEST_DELAY = 1

DAILY_VARIABLES = [
    "temperature_2m_mean",
    "temperature_2m_max",
    "temperature_2m_min",
    "relative_humidity_2m_mean",
    "relative_humidity_2m_max",
    "relative_humidity_2m_min",
    "precipitation_sum",
    "wind_speed_10m_max",
    "cloud_cover_mean"
]


def fetch_city_history(city, session):
    """Fetch historical weather data for one city."""

    params = {
        "latitude": city["latitude"],
        "longitude": city["longitude"],
        "start_date": START_DATE,
        "end_date": END_DATE,
        "daily": ",".join(DAILY_VARIABLES),
        "timezone": "Asia/Kolkata",
        "wind_speed_unit": "kmh",
        "precipitation_unit": "mm",
        "models": SOURCE_MODEL
    }

    for attempt in range(1, RETRY_LIMIT + 1):

        try:
            response = session.get(
                API_URL,
                params=params,
                timeout=REQUEST_TIMEOUT
            )

            response.raise_for_status()
            data = response.json()

            daily = data.get("daily")

            if not daily or not daily.get("time"):
                raise ValueError("No historical data returned")

            df = pd.DataFrame(daily)

            df["city"] = city["city"]
            df["state"] = city["state"]
            df["region"] = city["region"]
            df["latitude"] = city["latitude"]
            df["longitude"] = city["longitude"]

            print(
                f"Fetched {len(df)} records for {city['city']}"
            )

            return df

        except (requests.RequestException, ValueError) as error:

            print(
                f"Attempt {attempt}/{RETRY_LIMIT} failed "
                f"for {city['city']}: {error}"
            )

            if attempt < RETRY_LIMIT:
                time.sleep(5 * attempt)

    return None


def validate_historical_data(df):
    """Validate historical weather records before saving."""

    if df is None or df.empty:
        return pd.DataFrame()

    required_columns = [
        "time",
        "temperature_2m_mean",
        "temperature_2m_max",
        "temperature_2m_min",
        "relative_humidity_2m_mean",
        "relative_humidity_2m_max",
        "relative_humidity_2m_min",
        "precipitation_sum",
        "wind_speed_10m_max",
        "cloud_cover_mean"
    ]

    missing_columns = [
        column for column in required_columns
        if column not in df.columns
    ]

    if missing_columns:
        print("Validation failed. Missing columns:", missing_columns)
        return pd.DataFrame()

    valid = df.copy()

    numeric_columns = required_columns[1:]

    for column in numeric_columns:
        valid[column] = pd.to_numeric(
            valid[column],
            errors="coerce"
        )

    valid = valid.dropna(subset=required_columns)

    # Validate temperature ranges
    valid = valid[
        valid["temperature_2m_mean"].between(-90, 65)
        & valid["temperature_2m_max"].between(-90, 65)
        & valid["temperature_2m_min"].between(-90, 65)
    ]

    # Validate humidity ranges
    for column in [
        "relative_humidity_2m_mean",
        "relative_humidity_2m_max",
        "relative_humidity_2m_min"
    ]:
        valid = valid[valid[column].between(0, 100)]

    # Validate logical relationships
    valid = valid[
        (valid["temperature_2m_min"] <= valid["temperature_2m_mean"])
        & (valid["temperature_2m_mean"] <= valid["temperature_2m_max"])
        & (valid["relative_humidity_2m_min"] <= valid["relative_humidity_2m_mean"])
        & (valid["relative_humidity_2m_mean"] <= valid["relative_humidity_2m_max"])
    ]

    # Validate other weather measurements
    valid = valid[
        (valid["precipitation_sum"] >= 0)
        & (valid["wind_speed_10m_max"] >= 0)
        & valid["cloud_cover_mean"].between(0, 100)
    ]

    valid["time"] = pd.to_datetime(
        valid["time"],
        errors="coerce"
    )

    valid = valid.dropna(subset=["time"])

    valid = valid[
        valid["time"].between(
            pd.Timestamp(START_DATE),
            pd.Timestamp(END_DATE)
        )
    ]

    return valid.copy()


def save_historical_data(df):
    """Save validated historical records to SQLite."""

    if df is None or df.empty:
        return 0

    columns = [
        "city",
        "state",
        "region",
        "latitude",
        "longitude",
        "date",
        "temperature_mean_c",
        "temperature_max_c",
        "temperature_min_c",
        "humidity_mean_percent",
        "humidity_max_percent",
        "humidity_min_percent",
        "precipitation_sum_mm",
        "wind_speed_max_kmh",
        "cloud_cover_mean_percent",
        "source_model",
        "fetched_at_utc"
    ]

    save_df = pd.DataFrame({
        "city": df["city"],
        "state": df["state"],
        "region": df["region"],
        "latitude": df["latitude"],
        "longitude": df["longitude"],
        "date": df["time"].dt.strftime("%Y-%m-%d"),
        "temperature_mean_c": df["temperature_2m_mean"],
        "temperature_max_c": df["temperature_2m_max"],
        "temperature_min_c": df["temperature_2m_min"],
        "humidity_mean_percent": df["relative_humidity_2m_mean"],
        "humidity_max_percent": df["relative_humidity_2m_max"],
        "humidity_min_percent": df["relative_humidity_2m_min"],
        "precipitation_sum_mm": df["precipitation_sum"],
        "wind_speed_max_kmh": df["wind_speed_10m_max"],
        "cloud_cover_mean_percent": df["cloud_cover_mean"],
        "source_model": SOURCE_MODEL,
        "fetched_at_utc": datetime.now(
            timezone.utc
        ).isoformat()
    })

    records = [
        tuple(
            None if pd.isna(value) else value
            for value in row
        )
        for row in save_df[columns].itertuples(
            index=False,
            name=None
        )
    ]

    connection = sqlite3.connect(DB_PATH)

    try:
        cursor = connection.cursor()

        placeholders = ", ".join(["?"] * len(columns))

        cursor.executemany(
            f"""
            INSERT OR IGNORE INTO historical_weather
            ({", ".join(columns)})
            VALUES ({placeholders})
            """,
            records
        )

        inserted = max(cursor.rowcount, 0)

        connection.commit()

        return inserted

    finally:
        connection.close()


def show_progress(
    completed,
    total,
    successful,
    failed,
    valid_records,
    inserted_records,
    start_time
):
    """Display collection progress and statistics."""

    percentage = (
        completed / total * 100
        if total else 100
    )

    bar_length = 30

    filled_length = (
        int(bar_length * completed / total)
        if total else bar_length
    )

    progress_bar = (
        "#" * filled_length
        + "-" * (bar_length - filled_length)
    )

    elapsed = time.perf_counter() - start_time

    print("\n--------------------------------------")
    print(
        f"Progress: [{progress_bar}] "
        f"{percentage:.1f}%"
    )
    print(f"Cities completed: {completed}/{total}")
    print(f"Successful cities: {successful}")
    print(f"Failed cities: {len(failed)}")
    print(f"Valid records processed: {valid_records}")
    print(f"New records inserted: {inserted_records}")
    print(f"Elapsed time: {elapsed:.1f} seconds")
    print("--------------------------------------")


def get_database_summary():
    """Return historical database statistics."""

    connection = sqlite3.connect(DB_PATH)

    try:
        total_records = connection.execute(
            "SELECT COUNT(*) FROM historical_weather"
        ).fetchone()[0]

        total_cities = connection.execute(
            "SELECT COUNT(DISTINCT city) FROM historical_weather"
        ).fetchone()[0]

        return total_records, total_cities

    finally:
        connection.close()


def collect_all_historical_data():
    """Collect historical weather for all configured cities."""

    create_database()

    total_cities = len(CITIES)

    total_inserted = 0
    total_valid_records = 0
    successful_cities = 0
    failed_cities = []

    start_time = time.perf_counter()

    print("\n======================================")
    print(" ATMOSYNC HISTORICAL DATA COLLECTION")
    print("======================================")
    print("Source model:", SOURCE_MODEL)
    print("Period:", START_DATE, "to", END_DATE)
    print("Total cities:", total_cities)

    with requests.Session() as session:

        session.headers.update({
            "User-Agent": "AtmoSync/1.0"
        })

        for index, city in enumerate(CITIES, start=1):

            print(
                f"\n[{index}/{total_cities}] "
                f"Collecting {city['city']}..."
            )

            raw_df = fetch_city_history(city, session)

            if raw_df is None:

                failed_cities.append(city["city"])

                print("Collection failed for:", city["city"])

            else:

                valid_df = validate_historical_data(raw_df)

                valid_count = len(valid_df)
                total_valid_records += valid_count

                inserted = save_historical_data(valid_df)
                total_inserted += inserted

                if valid_count > 0:

                    successful_cities += 1

                    print("Valid records:", valid_count)
                    print("New records saved:", inserted)

                else:

                    failed_cities.append(city["city"])

                    print("No valid records available.")

            show_progress(
                completed=index,
                total=total_cities,
                successful=successful_cities,
                failed=failed_cities,
                valid_records=total_valid_records,
                inserted_records=total_inserted,
                start_time=start_time
            )

            if index < total_cities:
                time.sleep(REQUEST_DELAY)

    total_records, total_cities_stored = get_database_summary()

    elapsed = time.perf_counter() - start_time

    print("\n======================================")
    print(" HISTORICAL COLLECTION SUMMARY")
    print("======================================")
    print("Successful cities:", successful_cities)
    print("Failed cities:", failed_cities)
    print("Valid records processed:", total_valid_records)
    print("New records inserted:", total_inserted)
    print("Total historical records:", total_records)
    print("Cities stored in database:", total_cities_stored)
    print(f"Total execution time: {elapsed:.2f} seconds")

    if not failed_cities:
        print("\nAll cities processed successfully.")
    else:
        print("\nSome cities failed. Review the errors above.")

    print("Historical collection process finished.")


if __name__ == "__main__":
    collect_all_historical_data()
