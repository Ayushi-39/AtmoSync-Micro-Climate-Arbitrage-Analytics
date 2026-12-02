
import { useEffect, useState } from "react";
import {
  Activity,
  Database,
  Server,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  Clock,
  CloudSun,
} from "lucide-react";

const API_URL = "http://127.0.0.1:8000";

function Monitoring() {
  const [weatherRecords, setWeatherRecords] = useState([]);
  const [apiStatus, setApiStatus] = useState("Checking");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastChecked, setLastChecked] = useState(null);

  const fetchMonitoringData = async () => {
    setLoading(true);
    setError("");

    try {
      const [healthResponse, weatherResponse] = await Promise.all([
        fetch(`${API_URL}/health`),
        fetch(`${API_URL}/weather/current`),
      ]);

      if (!healthResponse.ok) {
        throw new Error("Backend health check failed.");
      }

      if (!weatherResponse.ok) {
        throw new Error("Unable to retrieve weather records.");
      }

      const healthData = await healthResponse.json();
      const weatherData = await weatherResponse.json();

      setApiStatus(
        healthData.status?.toLowerCase() === "ok" ||
        healthData.status?.toLowerCase() === "healthy"
          ? "Healthy"
          : "Online"
      );

      setWeatherRecords(weatherData.weather || []);
      setLastChecked(new Date());
    } catch (err) {
      setApiStatus("Offline");
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMonitoringData();

    const interval = setInterval(fetchMonitoringData, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  const validRecords = weatherRecords.filter(
    (record) =>
      record.city &&
      record.timestamp &&
      record.temperature_c !== null &&
      record.temperature_c !== undefined
  );

    const latestFetch = weatherRecords
    .map((record) => record.fetched_at_utc)
    .filter(Boolean)
    .sort()
    .at(-1);

  const latestFetchDate = latestFetch ? new Date(latestFetch) : null;

  const dataIsStale =
    !latestFetchDate ||
    Date.now() - latestFetchDate.getTime() > 3 * 60 * 60 * 1000;

  const uniqueCities = new Set(
    weatherRecords.map((record) => record.city)
  ).size;

  const monitoringCards = [
    {
      title: "Backend API",
      value: apiStatus,
      detail: "FastAPI service status",
      icon: Server,
      status:
        apiStatus === "Offline"
          ? "critical"
          : apiStatus === "Healthy"
            ? "success"
            : "warning",
    },
    {
      title: "Weather Records",
      value: weatherRecords.length,
      detail: "Records returned by current API",
      icon: Database,
      status: weatherRecords.length > 0 ? "success" : "warning",
    },
    {
      title: "City Coverage",
      value: `${uniqueCities} / 20`,
      detail: "Cities with available records",
      icon: CloudSun,
      status: uniqueCities > 0 ? "success" : "warning",
    },
    {
      title: "Data Freshness",
      value: dataIsStale ? "Stale" : "Fresh",
      detail: "Based on latest fetched timestamp",
      icon: Clock,
      status: dataIsStale ? "warning" : "success",
    },
  ];

  return (
    <section className="page-container monitoring-page">
      <div className="page-heading-row">
        <div>
          <p className="eyebrow">ATMOSYNC / MONITORING</p>
          <h1>Data & System Monitoring</h1>
          <p>
            Monitor backend availability, weather data quality and
            collection status.
          </p>
        </div>

        <button
          className="weather-refresh-btn"
          onClick={fetchMonitoringData}
          disabled={loading}
        >
          <RefreshCw size={16} className={loading ? "spin-icon" : ""} />
          {loading ? "Checking..." : "Refresh Status"}
        </button>
      </div>

      {error && (
        <div className="monitoring-alert">
          <AlertTriangle size={18} />
          <span>{error} Make sure the FastAPI backend is running.</span>
        </div>
      )}

      <div className="monitoring-status-banner">
        <div className="monitoring-status-icon">
          {apiStatus === "Offline" ? (
            <AlertTriangle size={22} />
          ) : (
            <Activity size={22} />
          )}
        </div>

        <div>
          <h3>
            {apiStatus === "Offline"
              ? "Backend connection unavailable"
              : "AtmoSync monitoring is active"}
          </h3>
          <p>
            {apiStatus === "Offline"
              ? "The backend could not be reached. Check your API server."
              : "Live backend and weather record checks are running."}
          </p>
        </div>

        <span
          className={`monitoring-live-indicator ${
            apiStatus === "Offline" ? "offline" : ""
          }`}
        >
          <span />
          {apiStatus}
        </span>
      </div>

      <div className="monitoring-card-grid">
        {monitoringCards.map((card) => {
          const Icon = card.icon;

          return (
            <div className="monitoring-card" key={card.title}>
              <div className="monitoring-card-top">
                <span>{card.title}</span>
                <Icon size={20} />
              </div>

              <h2>{card.value}</h2>
              <p>{card.detail}</p>

              <div className={`monitoring-card-status ${card.status}`}>
                {card.status === "success" ? (
                  <CheckCircle size={14} />
                ) : (
                  <AlertTriangle size={14} />
                )}
                {card.status === "success"
                  ? "Available"
                  : card.status === "critical"
                    ? "Unavailable"
                    : "Needs attention"}
              </div>
            </div>
          );
        })}
      </div>

      <div className="monitoring-section-grid">
        <div className="content-panel monitoring-panel">
          <div className="monitoring-panel-heading">
            <div>
              <h2>Data Collection Overview</h2>
              <p>Current weather records received from the backend.</p>
            </div>
            <Database size={21} />
          </div>

          <div className="monitoring-progress-item">
            <div>
              <span>Valid records</span>
              <strong>
                {validRecords.length} / {weatherRecords.length}
              </strong>
            </div>

            <div className="monitoring-progress-track">
              <div
                style={{
                  width: `${
                    weatherRecords.length
                      ? (validRecords.length / weatherRecords.length) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>

          <div className="monitoring-detail-row">
            <span>Unique cities reporting</span>
            <strong>{uniqueCities}</strong>
          </div>

          <div className="monitoring-detail-row">
            <span>Records with valid basic fields</span>
            <strong>{validRecords.length}</strong>
          </div>

          <div className="monitoring-detail-row">
            <span>Latest fetched timestamp</span>
            <strong>
              {latestFetchDate && !Number.isNaN(latestFetchDate.getTime())
                ? latestFetchDate.toLocaleString()
                : "Not available"}
            </strong>
          </div>
        </div>

        <div className="content-panel monitoring-panel">
          <div className="monitoring-panel-heading">
            <div>
              <h2>System Checks</h2>
              <p>Basic availability checks for AtmoSync services.</p>
            </div>
            <Activity size={21} />
          </div>

          <div className="monitoring-check-row">
            <div>
              <CheckCircle size={17} />
              <span>FastAPI health endpoint</span>
            </div>
            <strong>{apiStatus === "Offline" ? "Failed" : "Responding"}</strong>
          </div>

          <div className="monitoring-check-row">
            <div>
              {weatherRecords.length > 0 ? (
                <CheckCircle size={17} />
              ) : (
                <AlertTriangle size={17} />
              )}
              <span>Weather data endpoint</span>
            </div>
            <strong>
              {weatherRecords.length > 0 ? "Responding" : "No records"}
            </strong>
          </div>

          <div className="monitoring-check-row">
            <div>
              {dataIsStale ? (
                <AlertTriangle size={17} />
              ) : (
                <CheckCircle size={17} />
              )}
              <span>Data freshness</span>
            </div>
            <strong>{dataIsStale ? "Check required" : "Up to date"}</strong>
          </div>

          <div className="monitoring-check-row">
            <div>
              <Clock size={17} />
              <span>Automatic page refresh</span>
            </div>
            <strong>Every 5 minutes</strong>
          </div>
        </div>
      </div>

      <div className="content-panel monitoring-table-panel">
        <div className="monitoring-panel-heading">
          <div>
            <h2>City-wise Data Status</h2>
            <p>Availability of current weather records by city.</p>
          </div>
          <CloudSun size={21} />
        </div>

        {weatherRecords.length > 0 ? (
          <div className="monitoring-table-scroll">
            <table className="monitoring-table">
              <thead>
                <tr>
                  <th>City</th>
                  <th>Temperature</th>
                  <th>Humidity</th>
                  <th>Wind Speed</th>
                  <th>Data Status</th>
                </tr>
              </thead>

              <tbody>
                {weatherRecords.map((record, index) => (
                  <tr key={`${record.city}-${index}`}>
                    <td>{record.city}</td>
                    <td>
                      {record.temperature_c ?? "--"}°C
                    </td>
                    <td>
                      {record.humidity_percent ?? "--"}%
                    </td>
                    <td>
                      {record.wind_speed_kmh ?? "--"} km/h
                    </td>
                    <td>
                      <span className="monitoring-record-status">
                        <span />
                        Available
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="monitoring-empty">
            {loading
              ? "Loading city records..."
              : "No weather records are currently available."}
          </p>
        )}
      </div>

      <p className="monitoring-last-checked">
        Last monitoring check:{" "}
        {lastChecked ? lastChecked.toLocaleString() : "Waiting for data"}
      </p>
    </section>
  );
}

export default Monitoring;
