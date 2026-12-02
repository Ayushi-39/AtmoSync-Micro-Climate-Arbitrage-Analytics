
import { useEffect, useMemo, useState } from "react";

import {
  Search,
  MapPin,
  ThermometerSun,
  Droplets,
  Wind,
  CloudRain,
  Cloud,
  RefreshCw,
  Activity,
} from "lucide-react";

const REGIONS = ["All Regions", "North", "South", "East", "West", "Central"];

function Explorer() {
  const [weatherRecords, setWeatherRecords] = useState([]);
  const [selectedCity, setSelectedCity] = useState("Bhopal");
  const [selectedRegion, setSelectedRegion] = useState("All Regions");
  const [searchQuery, setSearchQuery] = useState("");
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
        throw new Error("Unable to load city weather data.");
      }

      const data = await response.json();
      const records = data.weather || [];

      setWeatherRecords(records);

      if (
        records.length > 0 &&
        !records.some((record) => record.city === selectedCity)
      ) {
        setSelectedCity(records[0].city);
      }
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

  const filteredCities = useMemo(() => {
    return weatherRecords
      .filter((city) => {
        const matchesRegion =
          selectedRegion === "All Regions" ||
          city.region === selectedRegion;

        const matchesSearch =
          city.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (city.state || "").toLowerCase().includes(searchQuery.toLowerCase());

        return matchesRegion && matchesSearch;
      })
      .sort((a, b) => a.city.localeCompare(b.city));
  }, [weatherRecords, selectedRegion, searchQuery]);

  const selectedWeather = weatherRecords.find(
    (city) => city.city === selectedCity
  );

  const regionCounts = weatherRecords.reduce((counts, city) => {
    const region = city.region || "Unknown";
    counts[region] = (counts[region] || 0) + 1;
    return counts;
  }, {});

  return (
    <section className="page-container">

      {/* HEADER */}
      <div className="page-heading">
        <div>
          <p className="eyebrow">ATMOSYNC / EXPLORER</p>
          <h1>City Explorer</h1>
          <p>
            Discover and explore live weather conditions across
            20 Indian cities and five geographical regions.
          </p>
        </div>

        <button
          className="weather-refresh-btn"
          onClick={fetchWeather}
          disabled={loading}
        >
          <RefreshCw size={16} />
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {/* CONNECTION STATUS */}
      <div className="weather-api-status">
        <span
          className={`status-dot ${
            apiError ? "offline" : "online"
          }`}
        />
        {loading
          ? "Loading city information..."
          : apiError
          ? "Backend connection failed"
          : `Live connection • ${weatherRecords.length} cities available`}
      </div>

      {apiError && (
        <div className="weather-error">{apiError}</div>
      )}

      {/* REGION OVERVIEW */}
      <div className="explorer-region-grid">
        {["North", "South", "East", "West", "Central"].map(
          (region) => (
            <button
              key={region}
              className={`explorer-region-card ${
                selectedRegion === region ? "active" : ""
              }`}
              onClick={() => setSelectedRegion(
                selectedRegion === region ? "All Regions" : region
              )}
            >
              <span>{region}</span>
              <strong>{regionCounts[region] || 0}</strong>
              <small>cities</small>
            </button>
          )
        )}
      </div>

      {/* CITY EXPLORER */}
      <div className="explorer-layout">

        {/* CITY LIST */}
        <div className="content-panel explorer-list-panel">

          <div className="explorer-list-heading">
            <div>
              <p className="eyebrow">EXPLORE LOCATIONS</p>
              <h2>Indian Cities</h2>
            </div>
            <span>{filteredCities.length} results</span>
          </div>

          <div className="explorer-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search city or state..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>

          <div className="explorer-filter">
            {REGIONS.map((region) => (
              <button
                key={region}
                className={
                  selectedRegion === region ? "active" : ""
                }
                onClick={() => setSelectedRegion(region)}
              >
                {region}
              </button>
            ))}
          </div>

          <div className="explorer-city-list">
            {loading && weatherRecords.length === 0 ? (
              <p className="weather-loading">
                Loading cities...
              </p>
            ) : filteredCities.length === 0 ? (
              <p className="weather-loading">
                No matching cities found.
              </p>
            ) : (
              filteredCities.map((city) => (
                <button
                  key={city.city}
                  className={`explorer-city-item ${
                    selectedCity === city.city ? "active" : ""
                  }`}
                  onClick={() => setSelectedCity(city.city)}
                >
                  <div className="explorer-city-icon">
                    <MapPin size={19} />
                  </div>

                  <div className="explorer-city-info">
                    <strong>{city.city}</strong>
                    <small>
                      {city.state} • {city.region}
                    </small>
                  </div>

                  <div className="explorer-city-temperature">
                    <strong>
                      {Number(city.temperature_c).toFixed(1)}°C
                    </strong>
                    <small>
                      {Number(city.humidity_percent).toFixed(0)}% humidity
                    </small>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* SELECTED CITY DETAILS */}
        <div className="explorer-detail-column">

          {selectedWeather ? (
            <>
              <article className="content-panel explorer-feature-card">

                <p className="eyebrow">SELECTED LOCATION</p>

                <div className="explorer-feature-heading">
                  <div>
                    <h2>{selectedWeather.city}</h2>
                    <p>
                      <MapPin size={14} />
                      {selectedWeather.state}, India
                    </p>
                  </div>

                  <span className="explorer-region-tag">
                    {selectedWeather.region}
                  </span>
                </div>

                <div className="explorer-main-temperature">
                  <ThermometerSun size={38} />
                  <strong>
                    {Number(selectedWeather.temperature_c).toFixed(1)}°
                  </strong>
                  <span>C</span>
                </div>

                <p className="explorer-condition-label">
                  Current temperature
                </p>

                <div className="explorer-weather-metrics">

                  <div>
                    <Droplets size={19} />
                    <span>Humidity</span>
                    <strong>
                      {selectedWeather.humidity_percent}%
                    </strong>
                  </div>

                  <div>
                    <Wind size={19} />
                    <span>Wind Speed</span>
                    <strong>
                      {selectedWeather.wind_speed_kmh} km/h
                    </strong>
                  </div>

                  <div>
                    <CloudRain size={19} />
                    <span>Precipitation</span>
                    <strong>
                      {selectedWeather.precipitation_mm} mm
                    </strong>
                  </div>

                  <div>
                    <Cloud size={19} />
                    <span>Cloud Cover</span>
                    <strong>
                      {selectedWeather.cloud_cover_percent}%
                    </strong>
                  </div>

                </div>

                <p className="explorer-timestamp">
                  Data fetched:{" "}
                  {selectedWeather.fetched_at_utc
                    ? new Date(
                        selectedWeather.fetched_at_utc
                      ).toLocaleString()
                    : "Timestamp unavailable"}
                </p>

              </article>

              {/* LOCATION INFORMATION */}
              <article className="content-panel explorer-location-card">
                <div className="section-title-row">
                  <div>
                    <p className="eyebrow">LOCATION INFORMATION</p>
                    <h2>Geographical Details</h2>
                  </div>
                  <Activity size={21} />
                </div>

                <div className="explorer-coordinate-grid">
                  <div>
                    <span>Latitude</span>
                    <strong>
                      {Number(selectedWeather.latitude).toFixed(4)}°
                    </strong>
                  </div>

                  <div>
                    <span>Longitude</span>
                    <strong>
                      {Number(selectedWeather.longitude).toFixed(4)}°
                    </strong>
                  </div>

                  <div>
                    <span>Region</span>
                    <strong>{selectedWeather.region}</strong>
                  </div>

                  <div>
                    <span>State</span>
                    <strong>{selectedWeather.state}</strong>
                  </div>
                </div>
              </article>
            </>
          ) : (
            <div className="content-panel weather-loading">
              {loading
                ? "Loading selected city..."
                : "Select a city to explore its weather."}
            </div>
          )}

        </div>
      </div>

      <p className="weather-last-updated">
        Weather values represent the latest stored current-weather
        records from the AtmoSync backend. They are not historical observations.
      </p>

    </section>
  );
}

export default Explorer;
