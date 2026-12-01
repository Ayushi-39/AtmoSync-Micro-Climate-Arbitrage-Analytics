
import pandas as pd


# Columns that must contain valid values
REQUIRED_COLUMNS = [
    "city",
    "timestamp",
    "temperature_c",
    "humidity_percent",
    "wind_speed_kmh",
    "precipitation_mm",
    "cloud_cover_percent",
    "source_type"
]

# Allowed ranges for weather measurements
VALID_RANGES = {
    "temperature_c": (-90, 60),
    "humidity_percent": (0, 100),
    "wind_speed_kmh": (0, 300),
    "precipitation_mm": (0, 1000),
    "cloud_cover_percent": (0, 100)
}


def validate_weather_data(df):

    # Work on a copy so the original data remains unchanged
    data = df.copy()

    # Store reasons why a record is rejected
    reasons = pd.Series("", index=data.index, dtype="object")

    # Check whether required columns exist
    missing_columns = [
        column for column in REQUIRED_COLUMNS
        if column not in data.columns
    ]

    if missing_columns:
        raise ValueError(
            f"Missing required columns: {missing_columns}"
        )

    # Check missing required values
    for column in REQUIRED_COLUMNS:

        missing_mask = (
            data[column].isna()
            | data[column].astype(str).str.strip().eq("")
        )

        reasons.loc[missing_mask] += (
            f"Missing {column}; "
        )

    # Convert weather measurements into numeric values
    for column in VALID_RANGES:

        data[column] = pd.to_numeric(
            data[column],
            errors="coerce"
        )

        # Identify values that could not be converted
        invalid_number = data[column].isna()

        reasons.loc[invalid_number] += (
            f"Invalid number in {column}; "
        )

        # Check the allowed range
        minimum, maximum = VALID_RANGES[column]

        out_of_range = (
            data[column].notna()
            & (
                (data[column] < minimum)
                | (data[column] > maximum)
            )
        )

        reasons.loc[out_of_range] += (
            f"Out of range: {column}; "
        )

    # Validate timestamps
    parsed_time = pd.to_datetime(
        data["timestamp"],
        errors="coerce"
    )

    invalid_timestamp = parsed_time.isna()

    reasons.loc[invalid_timestamp] += (
        "Invalid timestamp; "
    )

    # Separate invalid records
    invalid_mask = reasons.ne("")

    rejected = data.loc[invalid_mask].copy()
    rejected["rejection_reason"] = reasons.loc[invalid_mask]

    valid = data.loc[~invalid_mask].copy()

    # Remove duplicate records
    duplicate_mask = valid.duplicated(
        subset=["city", "timestamp", "source_type"],
        keep="first"
    )

    duplicates = valid.loc[duplicate_mask].copy()
    duplicates["rejection_reason"] = "Duplicate record"

    # Keep only unique valid records
    clean = valid.loc[~duplicate_mask].copy()

    # Combine invalid and duplicate records
    rejected = pd.concat(
        [rejected, duplicates],
        ignore_index=True
    )

    # Generate validation summary
    report = {
        "total_records": len(data),
        "valid_records": len(clean),
        "rejected_records": len(rejected),
        "duplicate_records": len(duplicates)
    }

    return clean, rejected, report
