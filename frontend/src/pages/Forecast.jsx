
import { useEffect, useMemo, useState } from "react";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  AreaChart,
  Area,
} from "recharts";

import {
  CloudSun,
  ThermometerSun,
  Droplets,
  Wind,
  CloudRain,
  RefreshCw,
  CalendarDays,
  Activity,
} from "lucide-react";

function Forecast() {
  const [cities, setCities] = useState([]);
  const [selectedCity, setSelectedCity] = useState("Bhopal");
  const [forecastRecords, setForecastRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  // Load available cities
  const fetchCities = async () => {
    try {
      const response = await fetch(
        "http://127.0.0.1:8000/weather/current"
      );

      if (!response.ok) {
        throw new Error("Unable to load city list.");
      }

      const data = await response.json();
      const records = data.weather || [];

      setCities(records);

      if (
        records.length > 0 &&
        !records.some((city) => city.city === selectedCity)
      ) {
        setSelectedCity(records[0].city);
      }
    } catch (error) {
      setApiError(error.message);
    }
  };

  // Load forecast for selected city
  const fetchForecast = async () => {
    if (!selectedCity) return;

    try {
      setLoading(true);
      setApiError("");

      const response = await fetch(
        `http://127.0.0.1:8000/weather/forecast/${encodeURIComponent(
          selectedCity
        )}?limit=24`
      );

      if (!response.ok) {
        throw new Error(
          `Unable to load forecast for ${selectedCity}.`
        );
      }

      const data = await response.json();

      const records = Array.isArray(data)
        ? data
        : data.forecast || data.records || data.weather || [];

      setForecastRecords(records);
    } catch (error) {
      setForecastRecords([]);
      setApiError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCities();
  }, []);

  useEffect(() => {
    fetchForecast();
  }, [selectedCity]);

  // Prepare chart data
  const chartData = useMemo(() => {
    return forecastRecords
      .filter((record) => record.timestamp || record.time)
      .map((record) => {
        const date = new Date(
          record.timestamp || record.time
        );

        return {
          ...record,
          chartTime: date.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          }),
          temperature: Number(record.temperature_c),
          humidity: Number(record.humidity_percent),
          wind: Number(record.wind_speed_kmh),
          precipitation: Number(record.precipitation_mm),
        };
      })
      .filter(
        (record) =>
          Number.isFinite(record.temperature) &&
          Number.isFinite(dateValue(record.timestamp || record.time))
      )
      .sort(
        (a, b) =>
          new Date(a.timestamp || a.time) -
          new Date(b.timestamp || b.time)
      );
  }, [forecastRecords]);

  function dateValue(value) {
    return new Date(value).getTime();
  }

  const temperatures = chartData.map(
    (record) => record.temperature
  );

  const averageTemperature = temperatures.length
    ? temperatures.reduce((sum, value) => sum + value, 0) /
      temperatures.length
    : 0;

  const minimumTemperature = temperatures.length
    ? Math.min(...temperatures)
    : 0;

  const maximumTemperature = temperatures.length
    ? Math.max(...temperatures)
    : 0;

  const averageHumidity = chartData.length
    ? chartData.reduce(
        (sum, record) => sum + (Number.isFinite(record.humidity) ? record.humidity : 0),
        0
      ) / chartData.length
    : 0;

  const selectedCityInfo = cities.find(
    (city) => city.city === selectedCity
  );

  return (
    <section className="page-container">

      {/* HEADER */}
      <div className="page-heading">
        <div>
          <p className="eyebrow">ATMOSYNC / FORECAST</p>
          <h1>Weather Forecast</h1>
          <p>
            Explore hourly weather model forecasts for monitored
            cities across India.
          </p>
        </div>

        <button
          className="weather-refresh-btn"
          onClick={fetchForecast}
          disabled={loading}
        >
          <RefreshCw size={16} />
          {loading ? "Loading..." : "Refresh Forecast"}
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
          ? "Loading forecast data..."
          : apiError
          ? "Forecast API connection failed"
          : `Connected • ${chartData.length} forecast records`}
      </div>

      {apiError && (
        <div className="weather-error">{apiError}</div>
      )}

      {/* CITY SELECTOR */}
      <div className="content-panel forecast-selector-panel">
        <div>
          <p className="eyebrow">LOCATION SELECTION</p>
          <h2>Select a City</h2>
          <p>Choose a city to explore its hourly forecast.</p>
        </div>

        <select
          value={selectedCity}
          onChange={(event) => setSelectedCity(event.target.value)}
          disabled={cities.length === 0}
        >
          {cities.map((city) => (
            <option key={city.city} value={city.city}>
              {city.city}, {city.state}
            </option>
          ))}
        </select>
      </div>

      {/* CITY INFO */}
      {selectedCityInfo && (
        <div className="forecast-city-banner">
          <div>
            <span className="eyebrow">SELECTED CITY</span>
            <h2>{selectedCityInfo.city}</h2>
            <p>
              {selectedCityInfo.state} • {selectedCityInfo.region} Region
            </p>
          </div>

          <div className="forecast-current-temp">
            <ThermometerSun size={27} />
            <strong>
              {Number(selectedCityInfo.temperature_c).toFixed(1)}°C
            </strong>
            <span>Current temperature</span>
          </div>
        </div>
      )}

      {loading && chartData.length === 0 && (
        <div className="content-panel weather-loading">
          Preparing hourly forecast...
        </div>
      )}

      {!loading && !apiError && chartData.length === 0 && (
        <div className="content-panel weather-loading">
          No hourly forecast records are available for this city.
        </div>
      )}

      {chartData.length > 0 && (
        <>

          {/* SUMMARY CARDS */}
          <div className="forecast-summary-grid">

            <article className="forecast-summary-card">
              <ThermometerSun size={22} />
              <span>Average Temperature</span>
              <h2>{averageTemperature.toFixed(1)}°C</h2>
            </article>

            <article className="forecast-summary-card">
              <TrendingIcon type="min" />
              <span>Minimum Temperature</span>
              <h2>{minimumTemperature.toFixed(1)}°C</h2>
            </article>

            <article className="forecast-summary-card">
              <CloudSun size={22} />
              <span>Maximum Temperature</span>
              <h2>{maximumTemperature.toFixed(1)}°C</h2>
            </article>

            <article className="forecast-summary-card">
              <Droplets size={22} />
              <span>Average Humidity</span>
              <h2>{averageHumidity.toFixed(1)}%</h2>
            </article>

          </div>

          {/* TEMPERATURE CHART */}
          <article className="content-panel forecast-chart-card">
            <div className="forecast-chart-heading">
              <div>
                <p className="eyebrow">HOURLY WEATHER MODEL</p>
                <h2>Temperature Forecast</h2>
                <p>Temperature variation across stored forecast hours.</p>
              </div>
              <ThermometerSun size={23} />
            </div>

            <div className="forecast-chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData}
                  margin={{ top: 15, right: 15, left: 5, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border)"
                  />

                  <XAxis
                    dataKey="chartTime"
                    tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                  />

                  <YAxis
                    unit="°C"
                    tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                  />

                  <Tooltip
                    formatter={(value) => [`${value}°C`, "Temperature"]}
                  />

                  <Line
                    type="monotone"
                    dataKey="temperature"
                    name="Temperature"
                    stroke="#20a783"
                    strokeWidth={3}
                    dot={{ r: 3 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </article>

          {/* HUMIDITY CHART */}
          <article className="content-panel forecast-chart-card">
            <div className="forecast-chart-heading">
              <div>
                <p className="eyebrow">ATMOSPHERIC MOISTURE</p>
                <h2>Humidity Forecast</h2>
                <p>Hourly relative humidity variation.</p>
              </div>
              <Droplets size={23} />
            </div>

            <div className="forecast-chart">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{ top: 15, right: 15, left: 5, bottom: 5 }}
                >
                  <defs>
                    <linearGradient
                      id="humidityGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#4b91d1"
                        stopOpacity={0.4}
                      />
                      <stop
                        offset="95%"
                        stopColor="#4b91d1"
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border)"
                  />

                  <XAxis
                    dataKey="chartTime"
                    tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                  />

                  <YAxis
                    domain={[0, 100]}
                    unit="%"
                    tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                  />

                  <Tooltip
                    formatter={(value) => [`${value}%`, "Humidity"]}
                  />

                  <Area
                    type="monotone"
                    dataKey="humidity"
                    name="Humidity"
                    stroke="#4b91d1"
                    fill="url(#humidityGradient)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </article>

          {/* HOURLY DETAILS */}
          <article className="content-panel forecast-table-panel">
            <div className="forecast-chart-heading">
              <div>
                <p className="eyebrow">FORECAST DETAILS</p>
                <h2>Hourly Weather Records</h2>
              </div>
              <CalendarDays size={22} />
            </div>

            <div className="forecast-table-scroll">
              <table className="forecast-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Temperature</th>
                    <th>Humidity</th>
                    <th>Wind</th>
                    <th>Precipitation</th>
                  </tr>
                </thead>

                <tbody>
                  {chartData.map((record, index) => (
                    <tr key={`${record.timestamp || record.time}-${index}`}>
                      <td>{record.chartTime}</td>
                      <td>
                        {record.temperature.toFixed(1)}°C
                      </td>
                      <td>
                        {Number.isFinite(record.humidity)
                          ? `${record.humidity}%`
                          : "—"}
                      </td>
                      <td>
                        {Number.isFinite(record.wind)
                          ? `${record.wind} km/h`
                          : "—"}
                      </td>
                      <td>
                        {Number.isFinite(record.precipitation)
                          ? `${record.precipitation} mm`
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          <p className="weather-last-updated">
            Forecast values are model-generated hourly estimates stored
            by the AtmoSync backend. They are not direct weather-station
            observations.
          </p>

        </>
      )}

    </section>
  );
}

// Small icon helper for minimum temperature
function TrendingIcon({ type }) {
  return type === "min" ? (
    <Activity size={22} />
  ) : (
    <Activity size={22} />
  );
}

export default Forecast;
