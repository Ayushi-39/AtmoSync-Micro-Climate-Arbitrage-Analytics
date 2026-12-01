
import pandas as pd

from pathlib import Path

from app.data.collector import collect_all_cities, save_weather_data
from app.data.validator import validate_weather_data

from app.database.db import (
    create_database,
    save_to_database,
    check_database
)


def run_weather_pipeline():

    print("\n========== ATMOSYNC PIPELINE STARTED ==========")

    # Step 1: Collect weather data
    weather_df, current_df = collect_all_cities()

    print("\nWeather collection completed.")

    # Step 2: Validate hourly forecast
    weather_df, rejected_hourly, hourly_report = (
        validate_weather_data(weather_df)
    )

    # Step 3: Validate current weather
    current_df, rejected_current, current_report = (
        validate_weather_data(current_df)
    )

    print("\nHourly validation:", hourly_report)
    print("Current validation:", current_report)

    # Step 4: Save rejected records separately
    all_rejected = pd.concat(
        [rejected_hourly, rejected_current],
        ignore_index=True
    )

    project_root = Path(__file__).resolve().parents[2]

    export_folder = project_root / "exports"
    export_folder.mkdir(parents=True, exist_ok=True)

    if not all_rejected.empty:
        rejected_path = export_folder / "rejected_records.csv"
        all_rejected.to_csv(rejected_path, index=False)
        print("Rejected records saved:", rejected_path)

    # Step 5: Save clean CSV files
    save_weather_data(weather_df, current_df)

    # Step 6: Save clean records to SQLite
    create_database()

    save_to_database(weather_df, current_df)

    # Step 7: Verify database
    check_database()

    print("\n========== ATMOSYNC PIPELINE COMPLETED ==========\n")


if __name__ == "__main__":
    run_weather_pipeline()
