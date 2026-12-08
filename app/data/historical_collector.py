
import sqlite3
import time
from datetime import datetime, timezone

import pandas as pd
import requests

from app.database.db import DB_PATH, create_database
from app.data.cities import CITIES


API_URL = "https://archive-api.open-meteo.com/v1/archive"

START_DATE = "2020-01-01"
END_DATE = "2025-12-31"

SOURCE_MODEL = "era5"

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

REQUEST_TIMEOUT = 120
RETRY_LIMIT = 3


def fetch_city_history(city, session):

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

    if not all(
        column in df.columns for column in required_columns
    ):
        print("Validation failed: Missing columns.")
        return pd.DataFrame()

    numeric_columns = required_columns[1:]

    for column in numeric_columns:
        df[column] = pd.to_numeric(
            df[column],
            errors="coerce"
        )

    valid = df.dropna(
        subset=required_columns
    ).copy()

    valid = valid[
        valid["temperature_2m_mean"].between(-90, 65)
        & valid["temperature_2m_max"].between(-90, 65)
        & valid["temperature_2m_min"].between(-90, 65)
    ]

    for column in [
        "relative_humidity_2m_mean",
        "relative_humidity_2m_max",
        "relative_humidity_2m_min"
    ]:
        valid = valid[valid[column].between(0, 100)]
	    # Validate logical temperature and humidity relationships
    valid = valid[
        (valid["temperature_2m_min"] <= valid["temperature_2m_mean"])
        & (valid["temperature_2m_mean"] <= valid["temperature_2m_max"])
        & (valid["relative_humidity_2m_min"] <= valid["relative_humidity_2m_mean"])
        & (valid["relative_humidity_2m_mean"] <= valid["relative_humidity_2m_max"])
    ]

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

    return valid


def save_historical_data(df):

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
    connection.close()

    return inserted


def collect_all_historical_data():

    create_database()

    total_inserted = 0
    successful_cities = 0
    failed_cities = []

    print("\n======================================")
    print(" ATMOSYNC HISTORICAL DATA COLLECTION")
    print("======================================")
    print("Model:", SOURCE_MODEL)
    print("Period:", START_DATE, "to", END_DATE)
    print("Cities:", len(CITIES))

    with requests.Session() as session:

        session.headers.update({
            "User-Agent": "AtmoSync/1.0"
        })

        for index, city in enumerate(CITIES, start=1):

            print(
                f"\n[{index}/{len(CITIES)}] "
                f"Collecting {city['city']}..."
            )

            raw_df = fetch_city_history(city, session)

            if raw_df is None:
                failed_cities.append(city["city"])
                continue

            valid_df = validate_historical_data(raw_df)

            inserted = save_historical_data(valid_df)

            total_inserted += inserted

            if not valid_df.empty:

                successful_cities += 1

                print("Valid records:", len(valid_df))
                print("New records saved:", inserted)

            else:

                failed_cities.append(city["city"])
                print("No valid records available.")

            time.sleep(1)

    print("\n======================================")
    print(" HISTORICAL COLLECTION SUMMARY")
    print("======================================")

    print("Successful cities:", successful_cities)
    print("Failed cities:", failed_cities)
    print("New records inserted:", total_inserted)

    connection = sqlite3.connect(DB_PATH)

    total_records = connection.execute(
        "SELECT COUNT(*) FROM historical_weather"
    ).fetchone()[0]

    total_cities = connection.execute(
        "SELECT COUNT(DISTINCT city) FROM historical_weather"
    ).fetchone()[0]

    connection.close()

    print("Total historical records:", total_records)
    print("Cities stored in database:", total_cities)


if __name__ == "__main__":
    collect_all_historical_data()
