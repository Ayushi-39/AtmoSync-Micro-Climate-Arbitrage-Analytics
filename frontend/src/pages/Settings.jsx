
import { useEffect, useState } from "react";
import {
  Settings as SettingsIcon,
  Palette,
  MapPin,
  Thermometer,
  RefreshCw,
  Database,
  Save,
  RotateCcw,
  CheckCircle,
} from "lucide-react";

const defaultPreferences = {
  defaultCity: "Bhopal",
  temperatureUnit: "C",
  refreshInterval: "5",
};

function Settings({ theme, setTheme }) {
  const [preferences, setPreferences] = useState(defaultPreferences);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("atmosync-preferences");

    if (stored) {
      try {
        setPreferences({
          ...defaultPreferences,
          ...JSON.parse(stored),
        });
      } catch {
        setPreferences(defaultPreferences);
      }
    }
  }, []);

  const updatePreference = (key, value) => {
    setPreferences((previous) => ({
      ...previous,
      [key]: value,
    }));
    setSaved(false);
  };

  const savePreferences = () => {
    localStorage.setItem(
      "atmosync-preferences",
      JSON.stringify(preferences)
    );
    setSaved(true);
  };

  const resetPreferences = () => {
    setPreferences(defaultPreferences);
    localStorage.setItem(
      "atmosync-preferences",
      JSON.stringify(defaultPreferences)
    );
    setTheme("dark");
    setSaved(true);
  };

  return (
    <section className="page-container settings-page">
      <div className="page-heading-row">
        <div>
          <p className="eyebrow">ATMOSYNC / SETTINGS</p>
          <h1>Platform Settings</h1>
          <p>Manage your AtmoSync application preferences.</p>
        </div>

        <SettingsIcon size={25} />
      </div>

      <div className="settings-layout">
        <div className="settings-main">

          {/* Appearance */}
          <div className="content-panel settings-panel">
            <div className="settings-panel-heading">
              <div className="settings-heading-icon">
                <Palette size={20} />
              </div>
              <div>
                <h2>Appearance</h2>
                <p>Choose how AtmoSync looks on your device.</p>
              </div>
            </div>

            <label className="settings-label" htmlFor="theme">
              Display theme
            </label>

            <select
              id="theme"
              className="settings-select"
              value={theme}
              onChange={(event) => setTheme(event.target.value)}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="system">System default</option>
            </select>
          </div>

          {/* Location */}
          <div className="content-panel settings-panel">
            <div className="settings-panel-heading">
              <div className="settings-heading-icon">
                <MapPin size={20} />
              </div>
              <div>
                <h2>Location Preferences</h2>
                <p>Choose your preferred default monitoring city.</p>
              </div>
            </div>

            <label className="settings-label" htmlFor="default-city">
              Default city
            </label>

            <select
              id="default-city"
              className="settings-select"
              value={preferences.defaultCity}
              onChange={(event) =>
                updatePreference("defaultCity", event.target.value)
              }
            >
              {[
                "Delhi",
                "Jaipur",
                "Lucknow",
                "Chandigarh",
                "Chennai",
                "Bengaluru",
                "Hyderabad",
                "Kochi",
                "Kolkata",
                "Patna",
                "Bhubaneswar",
                "Guwahati",
                "Mumbai",
                "Pune",
                "Ahmedabad",
                "Panaji",
                "Bhopal",
                "Indore",
                "Nagpur",
                "Raipur",
              ].map((city) => (
                <option value={city} key={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          {/* Weather preferences */}
          <div className="content-panel settings-panel">
            <div className="settings-panel-heading">
              <div className="settings-heading-icon">
                <Thermometer size={20} />
              </div>
              <div>
                <h2>Weather Preferences</h2>
                <p>Choose your preferred temperature unit.</p>
              </div>
            </div>

            <label className="settings-label" htmlFor="temperature">
              Temperature unit
            </label>

            <select
              id="temperature"
              className="settings-select"
              value={preferences.temperatureUnit}
              onChange={(event) =>
                updatePreference("temperatureUnit", event.target.value)
              }
            >
              <option value="C">Celsius (°C)</option>
              <option value="F">Fahrenheit (°F)</option>
            </select>
          </div>

          {/* Refresh preferences */}
          <div className="content-panel settings-panel">
            <div className="settings-panel-heading">
              <div className="settings-heading-icon">
                <RefreshCw size={20} />
              </div>
              <div>
                <h2>Data Refresh Preferences</h2>
                <p>Set your preferred dashboard refresh interval.</p>
              </div>
            </div>

            <label className="settings-label" htmlFor="refresh-interval">
              Refresh interval
            </label>

            <select
              id="refresh-interval"
              className="settings-select"
              value={preferences.refreshInterval}
              onChange={(event) =>
                updatePreference("refreshInterval", event.target.value)
              }
            >
              <option value="1">Every 1 minute</option>
              <option value="5">Every 5 minutes</option>
              <option value="15">Every 15 minutes</option>
              <option value="30">Every 30 minutes</option>
            </select>
          </div>

          <div className="settings-actions">
            <button
              className="settings-save-btn"
              onClick={savePreferences}
            >
              <Save size={16} />
              Save Preferences
            </button>

            <button
              className="settings-reset-btn"
              onClick={resetPreferences}
            >
              <RotateCcw size={16} />
              Reset Defaults
            </button>
          </div>

          {saved && (
            <div className="settings-success">
              <CheckCircle size={17} />
              Preferences saved successfully in this browser.
            </div>
          )}
        </div>

        {/* Platform information */}
        <aside className="content-panel settings-info-panel">
          <div className="settings-panel-heading">
            <div className="settings-heading-icon">
              <Database size={20} />
            </div>
            <div>
              <h2>Platform Information</h2>
              <p>AtmoSync system configuration.</p>
            </div>
          </div>

          <div className="settings-info-row">
            <span>Platform</span>
            <strong>AtmoSync</strong>
          </div>

          <div className="settings-info-row">
            <span>Backend</span>
            <strong>FastAPI</strong>
          </div>

          <div className="settings-info-row">
            <span>Database</span>
            <strong>SQLite</strong>
          </div>

          <div className="settings-info-row">
            <span>Weather source</span>
            <strong>Open-Meteo</strong>
          </div>

          <div className="settings-info-row">
            <span>Monitored cities</span>
            <strong>20</strong>
          </div>

          <div className="settings-info-row">
            <span>Data regions</span>
            <strong>5</strong>
          </div>

          <p className="settings-info-note">
            Weather information is model-based data retrieved from
            Open-Meteo. It should not be interpreted as direct
            weather-station observations.
          </p>
        </aside>
      </div>
    </section>
  );
}

export default Settings;
