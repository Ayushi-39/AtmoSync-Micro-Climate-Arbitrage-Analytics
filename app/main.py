
import sqlite3
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="AtmoSync API",
    description="Urban Micro-Climate Intelligence Platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Locate the database in the project root
PROJECT_ROOT = Path(__file__).resolve().parent.parent
DB_PATH = PROJECT_ROOT / "atmosync.db"


# Database connection function
def get_connection():
    if not DB_PATH.exists():
        raise HTTPException(
            status_code=500,
            detail="AtmoSync database not found"
        )

    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


@app.get("/")
def home():
    return {
        "message": "Welcome to AtmoSync API!",
        "status": "running",
        "project": "AtmoSync"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "AtmoSync Backend"
    }


# 1. Get all available cities
@app.get("/weather/cities")
def get_cities():
    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute("""
            SELECT DISTINCT
                city, state, region, latitude, longitude
            FROM weather_records
            ORDER BY city
        """)

        cities = [dict(row) for row in cursor.fetchall()]

        return {
            "total_cities": len(cities),
            "cities": cities
        }

    finally:
        connection.close()


# 2. Get latest current weather for every city
@app.get("/weather/current")
def get_current_weather():
    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute("""
            SELECT w.*
            FROM weather_records AS w
            WHERE w.source_type = 'current'
              AND w.fetched_at_utc = (
                  SELECT MAX(latest.fetched_at_utc)
                  FROM weather_records AS latest
                  WHERE latest.city = w.city
                    AND latest.source_type = 'current'
              )
            ORDER BY w.city
        """)

        records = [dict(row) for row in cursor.fetchall()]

        return {
            "total_records": len(records),
            "weather": records
        }

    finally:
        connection.close()


# 3. Get hourly forecast for a selected city
@app.get("/weather/forecast/{city}")
def get_city_forecast(
    city: str,
    limit: int = Query(default=24, ge=1, le=168)
):
    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute("""
            SELECT *
            FROM weather_records
            WHERE LOWER(city) = LOWER(?)
              AND source_type = 'forecast'
            ORDER BY timestamp ASC
            LIMIT ?
        """, (city, limit))

        records = [dict(row) for row in cursor.fetchall()]

        if not records:
            raise HTTPException(
                status_code=404,
                detail=f"No forecast data found for {city}"
            )

        return {
            "city": city.title(),
            "total_records": len(records),
            "forecast": records
        }

    finally:
        connection.close()

