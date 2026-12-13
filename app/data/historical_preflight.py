import math
import sqlite3
import sys
from datetime import date

from app.data.cities import CITIES
from app.data.historical_collector import (
    START_DATE,
    END_DATE,
    SOURCE_MODEL,
)
from app.database.db import DB_PATH


EXPECTED_CITY_COUNT = 20

REQUIRED_HISTORICAL_COLUMNS = {
    "id",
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
    "fetched_at_utc",
}

REQUIRED_UNIQUE_COLUMNS = {
    "city",
    "date",
    "source_model",
}


def validate_city_configuration():
    """Validate configured city names and geographic coordinates."""

    errors = []
    city_names = []

    for index, city in enumerate(CITIES, start=1):
        required_fields = [
            "city",
            "state",
            "latitude",
            "longitude",
            "region",
        ]

        missing = [
            field for field in required_fields
            if field not in city
        ]

        if missing:
            errors.append(
                f"City entry {index}: missing fields {missing}"
            )
            continue

        name = str(city["city"]).strip()

        if not name:
            errors.append(f"City entry {index}: empty city name")
            continue

        city_names.append(name.casefold())

        for coordinate, minimum, maximum in [
            ("latitude", -90, 90),
            ("longitude", -180, 180),
        ]:
            try:
                value = float(city[coordinate])

                if not math.isfinite(value):
                    raise ValueError

                if not minimum <= value <= maximum:
                    errors.append(
                        f"{name}: {coordinate} outside valid range"
                    )

            except (TypeError, ValueError):
                errors.append(
                    f"{name}: invalid {coordinate} value"
                )

        for field in ["state", "region"]:
            if not str(city[field]).strip():
                errors.append(
                    f"{name}: {field} cannot be empty"
                )

    duplicates = sorted(
        name for name in set(city_names)
        if city_names.count(name) > 1
    )

    if duplicates:
        errors.append(
            f"Duplicate city names: {duplicates}"
        )

    if len(CITIES) != EXPECTED_CITY_COUNT:
        errors.append(
            f"Expected {EXPECTED_CITY_COUNT} cities, "
            f"found {len(CITIES)}"
        )

    return errors


def validate_collection_settings():
    """Validate the historical collection date range and model."""

    errors = []

    try:
        start = date.fromisoformat(START_DATE)
        end = date.fromisoformat(END_DATE)

        if start > end:
            errors.append(
                "Historical start date is after end date"
            )

        expected_days = (end - start).days + 1

    except (TypeError, ValueError):
        errors.append("Invalid historical date configuration")
        expected_days = 0

    if not SOURCE_MODEL or not str(SOURCE_MODEL).strip():
        errors.append("Historical source model is empty")

    expected_records = len(CITIES) * expected_days

    return errors, expected_days, expected_records


def validate_database_schema():
    """Check database tables and historical uniqueness constraint."""

    errors = []

    if not DB_PATH.exists():
        return ["Database file does not exist"], 0

    try:
        database_uri = DB_PATH.as_uri() + "?mode=ro"

        connection = sqlite3.connect(
            database_uri,
            uri=True,
        )

        try:
            table = connection.execute(
                """
                SELECT name
                FROM sqlite_master
                WHERE type = 'table'
                AND name = 'historical_weather'
                """
            ).fetchone()

            if table is None:
                return [
                    "historical_weather table does not exist"
                ], 0

            table_info = connection.execute(
                "PRAGMA table_info(historical_weather)"
            ).fetchall()

            actual_columns = {
                row[1] for row in table_info
            }

            missing_columns = (
                REQUIRED_HISTORICAL_COLUMNS - actual_columns
            )

            if missing_columns:
                errors.append(
                    f"Missing database columns: "
                    f"{sorted(missing_columns)}"
                )

            unique_constraint_found = False

            indexes = connection.execute(
                "PRAGMA index_list(historical_weather)"
            ).fetchall()

            for index in indexes:
                if index[2] == 1:
                    index_name = index[1]

                    index_columns = {
                        row[2]
                        for row in connection.execute(
                            f'PRAGMA index_info("{index_name}")'
                        ).fetchall()
                    }

                    if index_columns == REQUIRED_UNIQUE_COLUMNS:
                        unique_constraint_found = True
                        break

            if not unique_constraint_found:
                errors.append(
                    "Required unique constraint on "
                    "(city, date, source_model) was not found"
                )

            record_count = connection.execute(
                """
                SELECT COUNT(*)
                FROM historical_weather
                """
            ).fetchone()[0]

            return errors, record_count

        finally:
            connection.close()

    except sqlite3.Error as error:
        return [f"Database inspection failed: {error}"], 0


def run_preflight_checks():
    """Run all pre-collection checks without changing project data."""

    print("\n" + "=" * 75)
    print("       ATMOSYNC - HISTORICAL COLLECTION PREFLIGHT")
    print("=" * 75)

    results = []

    city_errors = validate_city_configuration()
    results.append((
        "City configuration",
        city_errors,
    ))

    settings_errors, expected_days, expected_records = (
        validate_collection_settings()
    )

    results.append((
        "Collection settings",
        settings_errors,
    ))

    database_errors, existing_records = (
        validate_database_schema()
    )

    results.append((
        "Database schema",
        database_errors,
    ))

    failed_checks = 0

    for check_name, errors in results:
        if errors:
            failed_checks += 1
            print(f"\n[FAIL] {check_name}")

            for error in errors:
                print(f"       - {error}")
        else:
            print(f"\n[PASS] {check_name}")

    print("\n" + "-" * 75)
    print("COLLECTION CONFIGURATION SUMMARY")
    print("-" * 75)
    print(f"Configured cities:          {len(CITIES)}")
    print(f"Historical source model:    {SOURCE_MODEL}")
    print(f"Collection start date:      {START_DATE}")
    print(f"Collection end date:        {END_DATE}")
    print(f"Expected days per city:     {expected_days:,}")
    print(f"Expected historical rows:   {expected_records:,}")
    print(f"Existing historical rows:   {existing_records:,}")
    print(f"Failed check groups:        {failed_checks}")

    print("\n" + "=" * 75)

    if failed_checks:
        print("PREFLIGHT RESULT: FAILED")
        print("Resolve the errors before starting historical collection.")
    else:
        print("PREFLIGHT RESULT: PASSED")
        print("Configuration and database checks are successful.")
        print("Historical collection has NOT been started.")

    print("=" * 75)

    return failed_checks == 0


if __name__ == "__main__":
    success = run_preflight_checks()

    if not success:
        sys.exit(1)
