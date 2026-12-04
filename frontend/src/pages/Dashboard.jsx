
import { useEffect, useState } from "react";
import {
  Activity,
  MapPin,
  CloudSun,
  Database,
  Newspaper,
  ThermometerSun,
  CloudRain,
  Leaf,
  ArrowUpRight,
  Wind,
  Droplets,
  Lightbulb,
  CalendarDays,
} from "lucide-react";

const climateNews = [
  {
    category: "INDIA WEATHER OUTLOOK",
    date: "30 November 2026",
    title: "IMD releases India's winter climate outlook",
    description:
      "IMD expects above-normal minimum temperatures across most of India during December 2026 to February 2027. Some regions may still experience more cold-wave days.",
    source: "India Meteorological Department",
    url: "https://internal.imd.gov.in/press_release/20261130_pr_5536.pdf",
    icon: ThermometerSun,
    type: "forecast",
  },
  {
    category: "EXTREME WEATHER",
    date: "4 November 2026",
    title: "India faced extreme weather events on 92% of days",
    description:
      "The Climate India 2026 report by CSE and Down To Earth highlights the human, agricultural and infrastructure impact of extreme weather during the first nine months of 2026.",
    source: "Centre for Science and Environment",
    url: "https://www.cseindia.org/cse-and-down-to-earth-s-climate-india-2026-report-on-extreme-weather-events-released-13326",
    icon: CloudRain,
    type: "report",
  },
];

const climateFacts = [
  {
    icon: ThermometerSun,
    title: "Urban Heat Island",
    description:
      "Buildings, roads and concrete surfaces can make urban areas warmer than nearby rural areas.",
  },
  {
    icon: Droplets,
    title: "Relative Humidity",
    description:
      "Humidity describes how much water vapour is present in the air compared with the maximum it can hold.",
  },
  {
    icon: Wind,
    title: "Wind Patterns",
    description:
      "Wind speed and direction influence how heat, moisture and air pollutants move through a city.",
  },
];

function Dashboard() {
    const [weatherRecords, setWeatherRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [apiError, setApiError] = useState("");
    const [lastUpdated, setLastUpdated] = useState(null);
    const [selectedCity, setSelectedCity] = useState("Bhopal");

    const fetchWeather = async () => {
    try {
        setLoading(true);
        setApiError("");

        const response = await fetch(
        "http://127.0.0.1:8000/weather/current"
        );

        if (!response.ok) {
            throw new Error("Unable to fetch weather data.");
        }

        const data = await response.json();

        setWeatherRecords(data.weather || []);
        setLastUpdated(new Date());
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

    const sortedCities = [...weatherRecords].sort((a, b) =>
        a.city.localeCompare(b.city)
    );

    const latestFetchedAt = weatherRecords.length
        ? weatherRecords.reduce((latest, record) => {
            if (!record.fetched_at_utc) return latest;

            const current = new Date(record.fetched_at_utc);

            return !latest || current > latest ? current : latest;
        }, null)
        : null;

    const dataIsStale = latestFetchedAt
        ? Date.now() - latestFetchedAt.getTime() > 3 * 60 * 60 * 1000
        : false;
  return (
    <section className="page-container">

      {/* PAGE HEADER */}
      <div className="page-heading">
        <div>
          <p className="eyebrow">ATMOSYNC / OVERVIEW</p>
          <h1>Urban Climate Dashboard</h1>
          <p>
            Monitor weather conditions, explore climate information
            and understand environmental changes across Indian cities.
          </p>
        </div>

        <span className="page-tag">
          <Activity size={15} />
          Intelligence Overview
        </span>
      </div>

      {/* PLATFORM STATISTICS */}
      <div className="info-grid">

        <article className="info-card">
          <MapPin />
          <span>Cities Configured</span>
          <h2>20</h2>
          <small>Across 5 Indian regions</small>
        </article>

        <article className="info-card">
          <CloudSun />
          <span>Weather Parameters</span>
          <h2>5</h2>
          <small>
            Temperature, humidity, wind, precipitation and clouds
          </small>
        </article>

        <article className="info-card">
          <Database />
          <span>Data Storage</span>
          <h2>SQLite</h2>
          <small>Local weather database</small>
        </article>

        <article className="info-card">
          <Activity />
          <span>Data Pipeline</span>
          <h2>Automated</h2>
          <small>Scheduled collection and validation process</small>
        </article>

      </div>
            {/* LIVE WEATHER DATA */}
      <div className="dashboard-section">

        <div className="section-title-row">
          <div>
            <p className="eyebrow">LIVE WEATHER MONITORING</p>
            <h2>Current City Conditions</h2>
            <p>
              Weather information collected across your 20 monitored cities.
            </p>
          </div>

          <button
            className="weather-refresh-btn"
            onClick={fetchWeather}
            disabled={loading}
          >
            <Activity size={15} />
            {loading ? "Loading..." : "Refresh Data"}
          </button>
        </div>

        <div className="weather-api-status">
          <span className={`status-dot ${apiError ? "offline" : "online"}`} />
          <span>
            {loading
              ? "Connecting to AtmoSync API..."
              : apiError
              ? "API Connection Failed"
              : `API Connected • ${weatherRecords.length} city records received`}
          </span>
        </div>

        {apiError && (
          <div className="weather-error">
            {apiError} Check that your FastAPI backend is running.
          </div>
        )}

        {dataIsStale && !apiError && (
          <div className="weather-warning">
            <CalendarDays size={16} />
            Stored weather records are more than 3 hours old.
            Please refresh your backend data pipeline.
          </div>
        )}

        {loading && weatherRecords.length === 0 ? (
          <div className="content-panel weather-loading">
            Loading weather records from the backend...
          </div>
        ) : weatherRecords.length > 0 ? (
          <>
            <div className="weather-city-selector">
              <label htmlFor="dashboard-city">Select city</label>

              <select
                id="dashboard-city"
                value={selectedCity}
                onChange={(event) => setSelectedCity(event.target.value)}
              >
                {sortedCities.map((record) => (
                  <option key={record.city} value={record.city}>
                    {record.city}
                  </option>
                ))}
              </select>
            </div>

            {selectedWeather && (
              <div className="weather-live-card">
                <div className="weather-live-heading">
                  <div>
                    <p className="eyebrow">SELECTED CITY</p>
                    <h3>
                      {selectedWeather.city}, {selectedWeather.state}
                    </h3>
                    <span>{selectedWeather.region} India</span>
                  </div>

                  <CloudSun size={38} />
                </div>

                <div className="weather-temperature">
                  {selectedWeather.temperature_c}°C
                </div>

                <div className="weather-metrics">
                  <div className="live-metric">
                    <Droplets size={19} />
                    <span>Humidity</span>
                    <strong>{selectedWeather.humidity_percent}%</strong>
                  </div>

                  <div className="live-metric">
                    <Wind size={19} />
                    <span>Wind Speed</span>
                    <strong>{selectedWeather.wind_speed_kmh} km/h</strong>
                  </div>

                  <div className="live-metric">
                    <CloudRain size={19} />
                    <span>Precipitation</span>
                    <strong>{selectedWeather.precipitation_mm} mm</strong>
                  </div>

                  <div className="live-metric">
                    <CloudSun size={19} />
                    <span>Cloud Cover</span>
                    <strong>{selectedWeather.cloud_cover_percent}%</strong>
                  </div>
                </div>

                <p className="weather-record-time">
                  Weather timestamp: {selectedWeather.timestamp || "Not available"}
                </p>
              </div>
            )}

            <div className="city-weather-heading">
              <h3>All Monitored Cities</h3>
              <span>{weatherRecords.length} cities</span>
            </div>

            <div className="city-weather-grid">
              {sortedCities.map((record) => (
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
                </button>
              ))}
            </div>

            <p className="weather-last-updated">
              Latest backend fetch:{" "}
              {latestFetchedAt
                ? latestFetchedAt.toLocaleString()
                : "Not available"}
              {lastUpdated && (
                <> · Frontend checked: {lastUpdated.toLocaleTimeString()}</>
              )}
            </p>
          </>
        ) : (
          !loading && (
            <div className="content-panel weather-loading">
              No weather records are currently available.
            </div>
          )
        )}

      </div>

      {/* PLATFORM INTRODUCTION */}
      <div className="content-panel dashboard-intro">
        <div className="intro-icon">
          <CloudSun size={27} />
        </div>

        <div>
          <p className="eyebrow">ABOUT THE PLATFORM</p>
          <h2>Understanding the climate of our cities</h2>
          <p>
            AtmoSync is an urban and micro-climate intelligence
            platform designed to collect, validate, store and
            analyse weather model data across 20 Indian cities.
            It brings weather information, climate trends and
            environmental insights together in one place.
          </p>
        </div>
      </div>

      {/* CLIMATE NEWS */}
      <div className="dashboard-section">

        <div className="section-title-row">
          <div>
            <p className="eyebrow">STAY INFORMED</p>
            <h2>Climate & Environment News</h2>
            <p>
              Recent reports and developments related to India's climate.
            </p>
          </div>

          <span className="section-icon">
            <Newspaper size={21} />
          </span>
        </div>

        <div className="news-grid">

          {climateNews.map((news, index) => {
            const NewsIcon = news.icon;

            return (
              <article className="news-card" key={index}>

                <div className="news-card-top">
                  <span className="news-category">
                    {news.category}
                  </span>

                  <NewsIcon size={21} />
                </div>

                <p className="news-date">
                  <CalendarDays size={13} />
                  {news.date}
                </p>

                <h3>{news.title}</h3>

                <p className="news-description">
                  {news.description}
                </p>

                <div className="news-footer">
                  <span>{news.source}</span>

                  <a
                    href={news.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Read ${news.title}`}
                  >
                    Read report <ArrowUpRight size={15} />
                  </a>
                </div>

              </article>
            );
          })}

        </div>
      </div>

      {/* INDIA CLIMATE OUTLOOK */}
      <div className="dashboard-section">

        <div className="section-title-row">
          <div>
            <p className="eyebrow">SEASONAL OUTLOOK</p>
            <h2>India Climate Outlook</h2>
            <p>
              Key highlights from the latest IMD seasonal forecast.
            </p>
          </div>

          <span className="section-icon">
            <ThermometerSun size={21} />
          </span>
        </div>

        <div className="outlook-grid">

          <article className="outlook-card">
            <div className="outlook-icon">
              <ThermometerSun size={22} />
            </div>
            <span>WINTER 2026–27</span>
            <h3>Temperature Outlook</h3>
            <p>
              Above-normal minimum temperatures are likely over
              most parts of India during December 2026 to February 2027.
            </p>
          </article>

          <article className="outlook-card">
            <div className="outlook-icon">
              <CloudRain size={22} />
            </div>
            <span>DECEMBER 2026</span>
            <h3>Rainfall Outlook</h3>
            <p>
              IMD expects overall normal rainfall nationally,
              with regional differences across the country.
            </p>
          </article>

          <article className="outlook-card">
            <div className="outlook-icon">
              <Wind size={22} />
            </div>
            <span>WINTER 2026–27</span>
            <h3>Cold Wave Outlook</h3>
            <p>
              Cold-wave duration may be above normal in parts of
              the western Himalayas, Northeast and Central India.
            </p>
          </article>

        </div>

        <p className="outlook-source">
          Source: India Meteorological Department. These are
          seasonal probability forecasts, not city-level live readings.
          {" "}
          <a
            href="https://internal.imd.gov.in/press_release/20261130_pr_5536.pdf"
            target="_blank"
            rel="noopener noreferrer"
          >
            View official outlook <ArrowUpRight size={13} />
          </a>
        </p>

      </div>

      {/* CLIMATE KNOWLEDGE */}
      <div className="dashboard-section">

        <div className="section-title-row">
          <div>
            <p className="eyebrow">LEARN & EXPLORE</p>
            <h2>Climate Knowledge</h2>
            <p>
              Understand the environmental factors that shape urban climate.
            </p>
          </div>

          <span className="section-icon">
            <Lightbulb size={21} />
          </span>
        </div>

        <div className="facts-grid">

          {climateFacts.map((fact, index) => {
            const FactIcon = fact.icon;

            return (
              <article className="fact-card" key={index}>
                <div className="fact-icon">
                  <FactIcon size={21} />
                </div>

                <h3>{fact.title}</h3>
                <p>{fact.description}</p>
              </article>
            );
          })}

        </div>
      </div>

      {/* PLATFORM WORKFLOW */}
      <div className="content-panel workflow-panel">

        <div className="section-title-row">
          <div>
            <p className="eyebrow">HOW IT WORKS</p>
            <h2>AtmoSync Data Workflow</h2>
            <p>
              From weather data collection to climate intelligence.
            </p>
          </div>

          <span className="section-icon">
            <Database size={21} />
          </span>
        </div>

        <div className="workflow-grid">

          <div className="workflow-step">
            <span>01</span>
            <h3>Collect</h3>
            <p>Retrieve weather data from Open-Meteo.</p>
          </div>

          <div className="workflow-step">
            <span>02</span>
            <h3>Validate</h3>
            <p>Check data quality and required values.</p>
          </div>

          <div className="workflow-step">
            <span>03</span>
            <h3>Store</h3>
            <p>Save weather records in SQLite.</p>
          </div>

          <div className="workflow-step">
            <span>04</span>
            <h3>Analyse</h3>
            <p>Explore patterns through charts and insights.</p>
          </div>

        </div>
      </div>

      {/* FOOTNOTE */}
      <div className="dashboard-disclaimer">
        <Leaf size={15} />
        <p>
          Weather information is sourced from weather model/API data.
          Seasonal outlooks and news are provided separately for context.
          Always refer to official local advisories for weather warnings.
        </p>
      </div>

    </section>
  );
}

export default Dashboard;
