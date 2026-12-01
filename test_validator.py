
import pandas as pd

from app.data.validator import validate_weather_data


# Create sample weather records for testing
sample_data = pd.DataFrame([
    {
        "city": "Bhopal",
        "timestamp": "2026-11-30T10:00",
        "temperature_c": 25.5,
        "humidity_percent": 65,
        "wind_speed_kmh": 12,
        "precipitation_mm": 0,
        "cloud_cover_percent": 20,
        "source_type": "forecast"
    },
    {
        "city": "Indore",
        "timestamp": "2026-11-30T10:00",
        "temperature_c": 28.0,
        "humidity_percent": 150,
        "wind_speed_kmh": 10,
        "precipitation_mm": 0,
        "cloud_cover_percent": 30,
        "source_type": "forecast"
    },
    {
        "city": "Bhopal",
        "timestamp": "2026-11-30T10:00",
        "temperature_c": 25.5,
        "humidity_percent": 65,
        "wind_speed_kmh": 12,
        "precipitation_mm": 0,
        "cloud_cover_percent": 20,
        "source_type": "forecast"
    },
    {
        "city": "Delhi",
        "timestamp": "2026-11-30T10:00",
        "temperature_c": None,
        "humidity_percent": 70,
        "wind_speed_kmh": 8,
        "precipitation_mm": 0,
        "cloud_cover_percent": 10,
        "source_type": "forecast"
    }
])


# Run validation
clean, rejected, report = validate_weather_data(sample_data)

print("\nVALIDATION REPORT")
print("-----------------")

for key, value in report.items():
    print(f"{key}: {value}")

print("\nCLEAN RECORDS:")
print(clean[["city", "temperature_c", "humidity_percent"]])

print("\nREJECTED RECORDS:")
print(rejected[["city", "rejection_reason"]])
