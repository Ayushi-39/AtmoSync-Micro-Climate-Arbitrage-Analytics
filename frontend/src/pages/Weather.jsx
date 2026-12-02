
import { useEffect, useState } from "react";

import {
  CloudSun,
  ThermometerSun,
  Droplets,
  Wind,
  CloudRain,
  MapPin,
  Activity,
  RefreshCw,
  CalendarDays,
} from "lucide-react";

function Weather() {
  const [weatherRecords, setWeatherRecords] = useState([]);
  const [selectedCity, setSelectedCity] = useState("Bhopal");
  const [selectedRegion, setSelectedRegion] = useState("All");
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  const fetchWeather = async () => {
    try {
      setLoading(true);
      setApiError("");

      const response = await fetch(
        "http://127.0.0.1:8000/weather/current"
      );

      if (!response.ok) {
        throw new Error("Unable to retrieve weather data.");
      }

      const data = await response.json();
      setWeatherRecords(data.weather || []);
    } catch (error) {
      setApiError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather();

    const interval = setInterval(fetchWeather, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  const selectedWeather = weatherRecords.find(
    (record) => record.city === selectedCity
  );

  const regions = [
    "All",
    ...new Set(weatherRecords.map((record) => record.region)),
  ];

  const filteredCities = weatherRecords
    .filter(
      (record) =>
        selectedRegion === "All" ||
        record.region === selectedRegion
    )
    .sort((a, b) => a.city.localeCompare(b.city));

  const latestFetchedAt = weatherRecords.reduce(
    (latest, record) => {
      if (!record.fetched_at_utc) return latest;

      const current = new Date(record.fetched_at_utc);

      return !latest || current > latest ? current : latest;
    },
    null
  );

  const dataIsStale = latestFetchedAt
    ? Date.now() - latestFetchedAt.getTime() > 3 * 60 * 60 * 1000
    : false;

  const weatherMetrics = selectedWeather
    ? [
        {
          title: "Temperature",
          value: `${selectedWeather.temperature_c}°C`,
          icon: ThermometerSun,
          description: "Current air temperature",
        },
        {
          title: "Humidity",
          value: `${selectedWeather.humidity_percent}%`,
          icon: Droplets,
          description: "Relative humidity",
        },
        {
          title: "Wind Speed",
          value: `${selectedWeather.wind_speed_kmh} km/h`,
          icon: Wind,
          description: "Wind movement",
        },
        {
          title: "Precipitation",
          value: `${selectedWeather.precipitation_mm} mm`,
          icon: CloudRain,
          description: "Recorded precipitation",
        },
        {
          title: "Cloud Cover",
          value: `${selectedWeather.cloud_cover_percent}%`,
          icon: CloudSun,
          description: "Sky cloud coverage",
        },
      ]
    : [];

  return (
    <section className="page-container">

      {/* PAGE HEADER */}
      <div className="page-heading">
        <div>
          <p className="eyebrow">ATMOSYNC / WEATHER</p>
          <h1>Weather Intelligence</h1>
          <p>
            Explore current weather conditions across 20 Indian cities.
            Monitor temperature, humidity, wind and precipitation.
          </p>
        </div>

        <button
          className="weather-refresh-btn"
          onClick={fetchWeather}
          disabled={loading}
        >
          <RefreshCw size={16} />
          {loading ? "Refreshing..." : "Refresh Data"}
        </button>
      </div>

      {/* API STATUS */}
      <div className="weather-api-status">
        <span
          className={`status-dot ${
            apiError ? "offline" : "online"
          }`}
        />
        {loading
          ? "Connecting to AtmoSync API..."
          : apiError
          ? "API Connection Failed"
          : `Connected • ${weatherRecords.length} weather records available`}
      </div>

      {apiError && (
        <div className="weather-error">
          {apiError} Please check your backend connection.
        </div>
      )}

      {dataIsStale && !apiError && (
        <div className="weather-warning">
          <CalendarDays size={16} />
          Weather records are more than 3 hours old. Refresh your backend pipeline.
        </div>
      )}

      {/* LOADING STATE */}
      {loading && weatherRecords.length === 0 && (
        <div className="content-panel weather-loading">
          Loading city weather information...
        </div>
      )}

      {/* WEATHER CONTENT */}
      {weatherRecords.length > 0 && (
        <>

          {/* CITY SELECTOR */}
          <div className="content-panel weather-selection-panel">
            <div>
              <p className="eyebrow">CITY EXPLORER</p>
              <h2>Select a city</h2>
              <p>Choose a city to view its detailed weather information.</p>
            </div>

            <div className="weather-city-selector">
              <label htmlFor="weather-city">City</label>

              <select
                id="weather-city"
                value={selectedCity}
                onChange={(event) =>
                  setSelectedCity(event.target.value)
                }
              >
                {weatherRecords
                  .slice()
                  .sort((a, b) => a.city.localeCompare(b.city))
                  .map((record) => (
                    <option key={record.city} value={record.city}>
                      {record.city}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {/* SELECTED CITY OVERVIEW */}
          {selectedWeather && (
            <div className="weather-detail-panel">

              <div className="weather-detail-heading">
                <div>
                  <p className="eyebrow">CURRENT CONDITIONS</p>

                  <h2>
                    <MapPin size={21} />
                    {selectedWeather.city}
                  </h2>

                  <p>
                    {selectedWeather.state} • {selectedWeather.region} India
                  </p>
                </div>

                <CloudSun size={48} />
              </div>

              <div className="weather-main-temperature">
                {selectedWeather.temperature_c}°C
              </div>

              <p className="weather-record-time">
                Weather timestamp: {selectedWeather.timestamp || "Unavailable"}
              </p>

              <div className="weather-metric-grid">
                {weatherMetrics.map((metric) => {
                  const MetricIcon = metric.icon;

                  return (
                    <article className="weather-metric-card" key={metric.title}>
                      <div className="weather-metric-icon">
                        <MetricIcon size={21} />
                      </div>

                      <span>{metric.title}</span>
                      <h3>{metric.value}</h3>
                      <small>{metric.description}</small>
                    </article>
                  );
                })}
              </div>

            </div>
          )}

          {/* CITY COMPARISON */}
          <div className="dashboard-section">

            <div className="section-title-row">
              <div>
                <p className="eyebrow">CITY-WISE MONITORING</p>
                <h2>Weather Across Indian Cities</h2>
                <p>Compare temperature and humidity by city and region.</p>
              </div>

              <Activity size={22} />
            </div>

            <div className="weather-city-selector">
              <label htmlFor="weather-region">Filter region</label>

              <select
                id="weather-region"
                value={selectedRegion}
                onChange={(event) =>
                  setSelectedRegion(event.target.value)
                }
              >
                {regions.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </select>
            </div>

            <div className="city-weather-grid">
              {filteredCities.map((record) => (
                <button
                  type="button"
                  key={record.city}
                  className={`city-weather-card ${
                    selectedCity === record.city ? "selected" : ""
                  }`}
                  onClick={() => setSelectedCity(record.city)}
                >
                  <span>{record.city}</span>

                  <strong>{record.temperature_c}°C</strong>

                  <small>
                    <Droplets size={13} />
                    {record.humidity_percent}% humidity
                  </small>

                  <small>{record.region} India</small>
                </button>
              ))}
            </div>

          </div>

          {/* DATA TIMESTAMP */}
          <div className="weather-last-updated">
            <CalendarDays size={15} />
            Latest backend fetch:{" "}
            {latestFetchedAt
              ? latestFetchedAt.toLocaleString()
              : "Unavailable"}
          </div>

        </>
      )}

      {!loading && !apiError && weatherRecords.length === 0 && (
        <div className="content-panel weather-loading">
          No weather records are available at the moment.
        </div>
      )}

    </section>
  );
}

export default Weather;
