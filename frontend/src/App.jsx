

import { useEffect, useState } from "react";
import "./App.css";

function App() {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("atmosync-theme") || "dark";
  });

  useEffect(() => {
    const root = document.documentElement;

    if (theme === "system") {
      const prefersDark = window.matchMedia(
        "(prefers-color-scheme: dark)"
      ).matches;

      root.setAttribute("data-theme", prefersDark ? "dark" : "light");
    } else {
      root.setAttribute("data-theme", theme);
    }

    localStorage.setItem("atmosync-theme", theme);
  }, [theme]);

  return (
    <div className="app-container">

      <aside className="sidebar">
        <div className="logo">
          <div className="logo-icon">A</div>
          <div>
            <h2>AtmoSync</h2>
            <span>CLIMATE INTELLIGENCE</span>
          </div>
        </div>

        <p className="menu-label">WORKSPACE</p>

        <nav>
          <a className="nav-link active" href="#overview">
            <span>◫</span> Dashboard
          </a>
          <a className="nav-link" href="#weather">
            <span>☁</span> Weather Intelligence
          </a>
          <a className="nav-link" href="#analytics">
            <span>▥</span> Climate Analytics
          </a>
          <a className="nav-link" href="#cities">
            <span>◎</span> City Explorer
          </a>
          <a className="nav-link" href="#forecast">
            <span>◷</span> Forecast
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-status">
            <span className="status-dot"></span>
            Backend connected soon
          </div>
          <p>AtmoSync v1.0.0</p>
        </div>
      </aside>

      <main className="main-content" id="overview">

        <header className="topbar">
          <div>
            <p className="eyebrow">CLIMATE MONITORING PLATFORM</p>
            <h1>Urban Climate Overview</h1>
            <p className="subtitle">
              Understand weather patterns across Indian cities.
            </p>
          </div>

          <div className="topbar-actions">
            <div className="system-status">
              <span className="status-dot"></span>
              API integration pending
            </div>

            <select
              className="theme-select"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              aria-label="Choose appearance"
            >
              <option value="light">☀ Light</option>
              <option value="dark">☾ Dark</option>
              <option value="system">◐ System</option>
            </select>
          </div>
        </header>

        <section className="welcome-panel">
          <div className="welcome-content">
            <span className="welcome-tag">ATMOSYNC INTELLIGENCE</span>
            <h2>Climate insights.<br />Smarter city decisions.</h2>
            <p>
              Monitor weather conditions, discover temperature patterns
              and explore urban micro-climate indicators.
            </p>
            <a href="#weather" className="explore-button">
              Explore dashboard →
            </a>
          </div>
          <div className="welcome-art">
            <div className="orbit orbit-one"></div>
            <div className="orbit orbit-two"></div>
            <div className="planet">◉</div>
            <span className="art-leaf">✦</span>
          </div>
        </section>

        <section className="section-heading" id="weather">
          <div>
            <h2>Weather Overview</h2>
            <p>Weather indicators from monitored locations.</p>
          </div>
          <span className="data-tag">LIVE API · PENDING</span>
        </section>

        <section className="weather-grid">
          <div className="weather-card">
            <div className="metric-top">
              <span>Temperature</span>
              <span className="metric-icon">☀</span>
            </div>
            <h2>-- <small>°C</small></h2>
            <span className="metric-note">Awaiting live data</span>
          </div>

          <div className="weather-card">
            <div className="metric-top">
              <span>Humidity</span>
              <span className="metric-icon">◉</span>
            </div>
            <h2>-- <small>%</small></h2>
            <span className="metric-note">Awaiting live data</span>
          </div>

          <div className="weather-card">
            <div className="metric-top">
              <span>Wind Speed</span>
              <span className="metric-icon">≋</span>
            </div>
            <h2>-- <small>km/h</small></h2>
            <span className="metric-note">Awaiting live data</span>
          </div>

          <div className="weather-card">
            <div className="metric-top">
              <span>Precipitation</span>
              <span className="metric-icon">☂</span>
            </div>
            <h2>-- <small>mm</small></h2>
            <span className="metric-note">Awaiting live data</span>
          </div>
        </section>

        <section className="analytics-grid" id="analytics">

          <div className="content-card">
            <div className="card-heading">
              <div>
                <h3>Climate Analytics</h3>
                <p>Hourly temperature patterns</p>
              </div>
              <span className="coming-soon">COMING SOON</span>
            </div>

            <div className="chart-placeholder">
              <div className="chart-symbol">⌁</div>
              <h4>Climate trends will appear here</h4>
              <p>Interactive analytics will be connected to the API.</p>
            </div>
          </div>

          <div className="content-card" id="cities">
            <div className="card-heading">
              <div>
                <h3>City Monitoring</h3>
                <p>Data collection overview</p>
              </div>
              <span className="city-icon">◎</span>
            </div>

            <div className="city-stat">
              <span>Monitored cities</span>
              <strong>20</strong>
            </div>

            <div className="city-stat">
              <span>Weather source</span>
              <strong>Open-Meteo</strong>
            </div>

            <div className="city-stat">
              <span>Collection frequency</span>
              <strong>Hourly</strong>
            </div>
          </div>
        </section>

        <footer>
          AtmoSync © 2026 · Urban Micro-Climate Intelligence
        </footer>

      </main>
    </div>
  );
}

export default App;

