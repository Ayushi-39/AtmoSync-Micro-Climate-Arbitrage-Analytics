import sqlite3
from collections import Counter
from datetime import date, timedelta

from app.database.db import DB_PATH
from app.data.cities import CITIES


START_DATE = date(2020, 1, 1)
END_DATE = date(2025, 12, 31)
SOURCE_MODEL = "era5"

METRIC_COLUMNS = [
    "temperature_mean_c",
    "temperature_max_c",
    "temperature_min_c",
    "humidity_mean_percent",
    "humidity_max_percent",
    "humidity_min_percent",
    "precipitation_sum_mm",
    "wind_speed_max_kmh",
    "cloud_cover_mean_percent",
]

EXPECTED_DAYS = (END_DATE - START_DATE).days + 1


def generate_historical_quality_report():
    """Generate a read-only quality and coverage report for historical weather."""

    connection = sqlite3.connect(DB_PATH)

    total_records = 0
    total_missing_dates = 0
    total_null_values = 0
    total_duplicate_groups = 0
    total_invalid_dates = 0
    total_out_of_range = 0
    cities_with_data = 0

    expected_total = len(CITIES) * EXPECTED_DAYS

    print("\n" + "=" * 110)
    print("             ATMOSYNC - HISTORICAL WEATHER DATA QUALITY REPORT")
    print("=" * 110)
    print(f"Database: {DB_PATH}")
    print(f"Source model: {SOURCE_MODEL}")
    print(f"Date range: {START_DATE} to {END_DATE}")
    print(f"Expected days per city: {EXPECTED_DAYS}")
    print("-" * 110)

    header = (
        f"{'City':<15} {'Records':>9} {'Coverage':>10} "
        f"{'Missing':>9} {'Nulls':>8} {'Duplicates':>11}"
    )
    print(header)
    print("-" * 110)

    try:
        for city_info in CITIES:
            city = city_info["city"]

            query_columns = ["date"] + METRIC_COLUMNS
            sql = f"""
                SELECT {", ".join(query_columns)}
                FROM historical_weather
                WHERE city = ? AND source_model = ?
            """

            rows = connection.execute(
                sql, (city, SOURCE_MODEL)
            ).fetchall()

            record_count = len(rows)
            total_records += record_count

            if record_count:
                cities_with_data += 1

            valid_dates = []
            date_counts = Counter()
            null_count = 0
            invalid_dates = 0
            out_of_range = 0

            for row in rows:
                raw_date = row[0]

                for value in row[1:]:
                    if value is None:
                        null_count += 1

                try:
                    parsed_date = date.fromisoformat(str(raw_date))
                except (ValueError, TypeError):
                    invalid_dates += 1
                    continue

                if not START_DATE <= parsed_date <= END_DATE:
                    out_of_range += 1
                    continue

                valid_dates.append(parsed_date)
                date_counts[parsed_date] += 1

            distinct_dates = len(set(valid_dates))
            missing_dates = max(EXPECTED_DAYS - distinct_dates, 0)
            duplicate_groups = sum(
                1 for count in date_counts.values() if count > 1
            )

            coverage = (distinct_dates / EXPECTED_DAYS) * 100

            total_missing_dates += missing_dates
            total_null_values += null_count
            total_duplicate_groups += duplicate_groups
            total_invalid_dates += invalid_dates
            total_out_of_range += out_of_range

            print(
                f"{city:<15} {record_count:>9} {coverage:>9.2f}% "
                f"{missing_dates:>9} {null_count:>8} "
                f"{duplicate_groups:>11}"
            )

        overall_coverage = (
            (total_records - 0) / expected_total * 100
            if expected_total else 0
        )

        # Use distinct in-range dates across cities for accurate overall coverage.
        # Each city has its own expected daily records.
        overall_covered = 0

        for city_info in CITIES:
            city = city_info["city"]
            rows = connection.execute(
                """
                SELECT DISTINCT date
                FROM historical_weather
                WHERE city = ? AND source_model = ?
                """,
                (city, SOURCE_MODEL),
            ).fetchall()

            for row in rows:
                try:
                    parsed_date = date.fromisoformat(str(row[0]))
                    if START_DATE <= parsed_date <= END_DATE:
                        overall_covered += 1
                except (ValueError, TypeError):
                    pass

        overall_coverage = (
            overall_covered / expected_total * 100
            if expected_total else 0
        )

        print("-" * 110)
        print("OVERALL QUALITY SUMMARY")
        print("-" * 110)
        print(f"Configured cities:             {len(CITIES)}")
        print(f"Cities with historical data:   {cities_with_data}")
        print(f"Total historical records:      {total_records:,}")
        print(f"Expected historical records:   {expected_total:,}")
        print(f"Missing daily records:         {total_missing_dates:,}")
        print(f"Overall date coverage:         {overall_coverage:.2f}%")
        print(f"Missing weather values:        {total_null_values:,}")
        print(f"Duplicate date groups:         {total_duplicate_groups:,}")
        print(f"Invalid date rows:             {total_invalid_dates:,}")
        print(f"Out-of-range date rows:        {total_out_of_range:,}")
        print("=" * 110)
        print("Report completed. The database was not modified.")
        print("=" * 110)

    finally:
        connection.close()


if __name__ == "__main__":
    generate_historical_quality_report()
