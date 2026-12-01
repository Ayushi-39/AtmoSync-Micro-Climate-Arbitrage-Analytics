
import requests
import pandas as pd
from datetime import datetime, timezone
from pathlib import Path
from app.database.db import create_database, save_to_database, check_database
from app.data.validator import validate_weather_data

# Open-Meteo forecast API endpoint
API_URL = "https://api.open-meteo.com/v1/forecast"

# Weather variables we want to collect
HOURLY_VARIABLES = [
    "temperature_2m",
    "relative_humidity_2m",
    "wind_speed_10m",
    "precipitation",
    "cloud_cover"
]

CURRENT_VARIABLES = [
    "temperature_2m",
    "relative_humidity_2m",
    "wind_speed_10m",
    "precipitation",
    "cloud_cover"
]


def collect_city_weather(city):

    # Parameters sent to Open-Meteo
    params = {
        "latitude": city["latitude"],
        "longitude": city["longitude"],
        "current": ",".join(CURRENT_VARIABLES),
        "hourly": ",".join(HOURLY_VARIABLES),
        "forecast_days": 1,
        "timezone": "Asia/Kolkata",
        "temperature_unit": "celsius",
        "wind_speed_unit": "kmh",
        "precipitation_unit": "mm"
    }

    print(f"Fetching weather for {city['city']}...")

    # Send GET request to the API
    response = requests.get(
        API_URL,
        params=params,
        timeout=30
    )

    # Raise an error if the API request failed
    response.raise_for_status()

    # Convert JSON response into a Python dictionary
    data = response.json()
    
    current = data["current"]

    current_row = {
        "city": city["city"],
        "state": city["state"],
        "region": city["region"],
        "latitude": city["latitude"],
        "longitude": city["longitude"],
        "timestamp": current["time"],
        "temperature_c": current["temperature_2m"],
        "humidity_percent": current["relative_humidity_2m"],
        "wind_speed_kmh": current["wind_speed_10m"],
        "precipitation_mm": current["precipitation"],
        "cloud_cover_percent": current["cloud_cover"],
        "fetched_at_utc": datetime.now(timezone.utc).isoformat(),
        "source_type": "current"
    }

    # Extract hourly weather information
    hourly = data["hourly"]

    # Create one row for each hourly timestamp
    df = pd.DataFrame({
        "timestamp": hourly["time"],
        "temperature_c": hourly["temperature_2m"],
        "humidity_percent": hourly["relative_humidity_2m"],
        "wind_speed_kmh": hourly["wind_speed_10m"],
        "precipitation_mm": hourly["precipitation"],
        "cloud_cover_percent": hourly["cloud_cover"]
    })

    # Add city information to every row
    df["city"] = city["city"]
    df["state"] = city["state"]
    df["region"] = city["region"]
    df["latitude"] = city["latitude"]
    df["longitude"] = city["longitude"]

    # Record when our application collected the response
    df["fetched_at_utc"] = datetime.now(
        timezone.utc
    ).isoformat()

    # Identify the data source type
    df["source_type"] = "forecast"

    # Return the completed table
    return df, current_row


def collect_all_cities():

    # Import our previously created city list
    from app.data.cities import CITIES

    all_weather = []
    all_current = []

    # Collect weather for each city
    for city in CITIES:

        try:
            city_df, current_row = collect_city_weather(city)
            
            all_weather.append(city_df)
            all_current.append(current_row)

            print(f"Success: {city['city']}")

        except requests.RequestException as error:
            print(f"API error for {city['city']}: {error}")

        except (KeyError, TypeError, ValueError) as error:
            print(f"Data error for {city['city']}: {error}")

    # Stop if no city returned valid data
    if not all_weather:
        raise RuntimeError("No weather data was collected.")

    # Combine all city tables into one DataFrame
    final_df = pd.concat(all_weather, ignore_index=True)

    current_df = pd.DataFrame(all_current)

    return final_df, current_df

    # Validate hourly forecast
    weather_df, rejected_hourly, hourly_report = (
        validate_weather_data(weather_df)
    )

    # Validate current weather
    current_df, rejected_current, current_report = (
        validate_weather_data(current_df)
    )

    # Display validation reports
    print("\nHOURLY VALIDATION:")
    print(hourly_report)

    print("\nCURRENT WEATHER VALIDATION:")
    print(current_report)

    # Combine rejected records
    all_rejected = pd.concat(
        [rejected_hourly, rejected_current],
        ignore_index=True
    )

    # Save rejected records for inspection
    if not all_rejected.empty:
        rejected_path = (
            Path(__file__).resolve().parents[2]
            / "exports"
            / "rejected_records.csv"
        )

        all_rejected.to_csv(rejected_path, index=False)
        print("Rejected records saved:", rejected_path)



def save_weather_data(df, current_df):

    # Find the main AtmoSync project folder
    project_root = Path(__file__).resolve().parents[2]

    # Create exports folder if it does not exist
    export_folder = project_root / "exports"
    export_folder.mkdir(parents=True, exist_ok=True)

    # Define both CSV file paths
    hourly_path = export_folder / "hourly_forecast.csv"
    current_path = export_folder / "current_weather.csv"

    # Save both datasets
    df.to_csv(hourly_path, index=False)
    current_df.to_csv(current_path, index=False)

    print("\nWeather data saved successfully!")
    print("Hourly forecast:", hourly_path)
    print("Current weather:", current_path)
    


if __name__ == "__main__":

    print("\nStarting AtmoSync weather collection...\n")

    weather_df, current_df = collect_all_cities()

    print("\nCollected data preview:")
    print(weather_df.head())

    print("\nTotal records:", len(weather_df))
    print("Total cities:", weather_df["city"].nunique())

    save_weather_data(weather_df, current_df)
    
    create_database()

    save_to_database(weather_df, current_df)

    check_database()
    
    