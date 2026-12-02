
import { useEffect, useState } from "react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

import {
  Activity,
  ThermometerSun,
  Droplets,
  Wind,
  RefreshCw,
  TrendingUp,
  TrendingDown,
} from "lucide-react";

function Analytics() {
  const [weatherRecords, setWeatherRecords] = useState([]);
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
        throw new Error("Unable to retrieve analytics data.");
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

  const validRecords = weatherRecords.filter(
    (record) =>
      Number.isFinite(Number(record.temperature_c)) &&
      Number.isFinite(Number(record.humidity_percent))
  );

  const average = (records, field) => {
    if (!records.length) return 0;

    return (
      records.reduce(
        (sum, record) => sum + Number(record[field] || 0),
        0
      ) / records.length
    );
  };

  const averageTemperature = average(
    validRecords,
    "temperature_c"
  );

  const averageHumidity = average(
    validRecords,
    "humidity_percent"
  );

  const averageWind = average(
    weatherRecords,
    "wind_speed_kmh"
  );

  const hottestCity = validRecords.length
    ? validRecords.reduce((highest, record) =>
        Number(record.temperature_c) >
        Number(highest.temperature_c)
          ? record
          : highest
      )
    : null;

  const coolestCity = validRecords.length
    ? validRecords.reduce((lowest, record) =>
        Number(record.temperature_c) <
        Number(lowest.temperature_c)
          ? record
          : lowest
      )
    : null;

  const temperatureData = [...validRecords]
    .sort(
      (a, b) =>
        Number(b.temperature_c) -
        Number(a.temperature_c)
    )
    .map((record) => ({
      city: record.city,
      temperature: Number(record.temperature_c),
    }));

  const humidityData = [...validRecords]
    .sort(
      (a, b) =>
        Number(b.humidity_percent) -
        Number(a.humidity_percent)
    )
    .map((record) => ({
      city: record.city,
      humidity: Number(record.humidity_percent),
    }));

  const regionGroups = weatherRecords.reduce((groups, record) => {
    const region = record.region || "Unknown";

    if (!groups[region]) {
      groups[region] = [];
    }

    groups[region].push(record);

    return groups;
  }, {});

  const regionData = Object.entries(regionGroups).map(
    ([region, records]) => ({
      region,
      temperature: Number(
        average(records, "temperature_c").toFixed(1)
      ),
      humidity: Number(
        average(records, "humidity_percent").toFixed(1)
      ),
      cities: records.length,
    })
  );

  const regionHumidityData = regionData.map((record) => ({
    name: record.region,
    value: record.humidity,
  }));

  const PIE_COLORS = [
    "#20a783",
    "#4b91d1",
    "#e6a23c",
    "#9674cf",
    "#e47777",
  ];

  return (
    <section className="page-container">

      {/* PAGE HEADER */}
      <div className="page-heading">
        <div>
          <p className="eyebrow">ATMOSYNC / ANALYTICS</p>
          <h1>Climate Analytics</h1>
          <p>
            Analyse and compare current weather conditions
            across cities and regions of India.
          </p>
        </div>

        <button
          className="weather-refresh-btn"
          onClick={fetchWeather}
          disabled={loading}
        >
          <RefreshCw size={16} />
          {loading ? "Loading..." : "Refresh Data"}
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
          ? "Loading analytics data..."
          : apiError
          ? "API Connection Failed"
          : `Connected • ${weatherRecords.length} city records`}
      </div>

      {apiError && (
        <div className="weather-error">
          {apiError}
        </div>
      )}

      {loading && weatherRecords.length === 0 && (
        <div className="content-panel weather-loading">
          Preparing climate analytics...
        </div>
      )}

      {weatherRecords.length > 0 && (
        <>

          {/* SUMMARY CARDS */}
          <div className="analytics-summary-grid">

            <article className="analytics-summary-card">
              <ThermometerSun size={23} />
              <span>Average Temperature</span>
              <h2>{averageTemperature.toFixed(1)}°C</h2>
              <small>Across available cities</small>
            </article>

            <article className="analytics-summary-card">
              <Droplets size={23} />
              <span>Average Humidity</span>
              <h2>{averageHumidity.toFixed(1)}%</h2>
              <small>Relative humidity</small>
            </article>

            <article className="analytics-summary-card">
              <Wind size={23} />
              <span>Average Wind Speed</span>
              <h2>{averageWind.toFixed(1)} km/h</h2>
              <small>Across available cities</small>
            </article>

            <article className="analytics-summary-card">
              <Activity size={23} />
              <span>Cities Analysed</span>
              <h2>{validRecords.length}</h2>
              <small>Valid temperature records</small>
            </article>

          </div>

          {/* TEMPERATURE COMPARISON */}
          <div className="analytics-chart-grid">

            <article className="content-panel analytics-chart-card">
              <div className="analytics-chart-heading">
                <div>
                  <p className="eyebrow">CITY COMPARISON</p>
                  <h2>Temperature by City</h2>
                  <p>Current temperature in Celsius.</p>
                </div>
                <ThermometerSun size={22} />
              </div>

              <div className="analytics-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={temperatureData}
                    margin={{
                      top: 15,
                      right: 10,
                      left: 0,
                      bottom: 55,
                    }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="var(--border)"
                    />

                    <XAxis
                      dataKey="city"
                      angle={-45}
                      textAnchor="end"
                      interval={0}
                      tick={{ fill: "var(--text-secondary)", fontSize: 10 }}
                      height={75}
                    />

                    <YAxis
                      unit="°C"
                      tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                    />

                    <Tooltip
                      formatter={(value) => [`${value}°C`, "Temperature"]}
                    />

                    <Bar
                      dataKey="temperature"
                      fill="#20a783"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>

            {/* HUMIDITY COMPARISON */}
            <article className="content-panel analytics-chart-card">
              <div className="analytics-chart-heading">
                <div>
                  <p className="eyebrow">MOISTURE ANALYSIS</p>
                  <h2>Humidity by City</h2>
                  <p>Current relative humidity percentage.</p>
                </div>
                <Droplets size={22} />
              </div>

              <div className="analytics-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={humidityData}
                    margin={{
                      top: 15,
                      right: 10,
                      left: 0,
                      bottom: 55,
                    }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="var(--border)"
                    />

                    <XAxis
                      dataKey="city"
                      angle={-45}
                      textAnchor="end"
                      interval={0}
                      tick={{ fill: "var(--text-secondary)", fontSize: 10 }}
                      height={75}
                    />

                    <YAxis
                      unit="%"
                      domain={[0, 100]}
                      tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                    />

                    <Tooltip
                      formatter={(value) => [`${value}%`, "Humidity"]}
                    />

                    <Bar
                      dataKey="humidity"
                      fill="#4b91d1"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>

          </div>

          {/* REGIONAL ANALYSIS */}
          <div className="analytics-chart-grid">

            <article className="content-panel analytics-chart-card">
              <div className="analytics-chart-heading">
                <div>
                  <p className="eyebrow">REGIONAL ANALYSIS</p>
                  <h2>Average Temperature by Region</h2>
                  <p>Comparison across five Indian regions.</p>
                </div>
                <Activity size={22} />
              </div>

              <div className="analytics-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={regionData}
                    margin={{ top: 15, right: 15, left: 0, bottom: 5 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="var(--border)"
                    />

                    <XAxis
                      dataKey="region"
                      tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                    />

                    <YAxis
                      unit="°C"
                      tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                    />

                    <Tooltip
                      formatter={(value) => [`${value}°C`, "Average temperature"]}
                    />

                    <Bar
                      dataKey="temperature"
                      fill="#20a783"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>

            {/* REGIONAL HUMIDITY */}
            <article className="content-panel analytics-chart-card">
              <div className="analytics-chart-heading">
                <div>
                  <p className="eyebrow">HUMIDITY DISTRIBUTION</p>
                  <h2>Regional Humidity</h2>
                  <p>Average humidity across Indian regions.</p>
                </div>
                <Droplets size={22} />
              </div>

              <div className="analytics-chart analytics-pie-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={regionHumidityData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      outerRadius={105}
                      label={({ name, value }) => `${name}: ${value}%`}
                    >
                      {regionHumidityData.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={PIE_COLORS[index % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>

                    <Tooltip
                      formatter={(value) => [`${value}%`, "Average humidity"]}
                    />

                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </article>

          </div>

          {/* INSIGHTS */}
          <div className="dashboard-section">

            <div className="section-title-row">
              <div>
                <p className="eyebrow">AUTOMATED INSIGHTS</p>
                <h2>Weather Highlights</h2>
                <p>Key observations from the current city records.</p>
              </div>
              <Activity size={22} />
            </div>

            <div className="analytics-insights-grid">

              <article className="analytics-insight-card">
                <TrendingUp size={22} />
                <span>Highest Temperature</span>
                <h3>
                  {hottestCity
                    ? `${hottestCity.temperature_c}°C`
                    : "Unavailable"}
                </h3>
                <p>{hottestCity?.city || "No city data"}</p>
              </article>

              <article className="analytics-insight-card">
                <TrendingDown size={22} />
                <span>Lowest Temperature</span>
                <h3>
                  {coolestCity
                    ? `${coolestCity.temperature_c}°C`
                    : "Unavailable"}
                </h3>
                <p>{coolestCity?.city || "No city data"}</p>
              </article>

              <article className="analytics-insight-card">
                <Droplets size={22} />
                <span>Highest Humidity</span>
                <h3>
                  {weatherRecords.length
                    ? `${Math.max(
                        ...weatherRecords.map((record) =>
                          Number(record.humidity_percent) || 0
                        )
                      )}%`
                    : "Unavailable"}
                </h3>
                <p>Among available city records</p>
              </article>

            </div>
          </div>

          <p className="weather-last-updated">
            Analytics are calculated from the latest stored current-weather
            records. They are not historical climate trends.
          </p>

        </>
      )}

      {!loading && !apiError && weatherRecords.length === 0 && (
        <div className="content-panel weather-loading">
          No weather records are available for analysis.
        </div>
      )}

    </section>
  );
}

export default Analytics;
