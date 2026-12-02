


import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import MainLayout from "./Layouts/MainLayout";

import Dashboard from "./pages/Dashboard";
import Weather from "./pages/Weather";
import Analytics from "./pages/Analytics";
import Explorer from "./pages/Explorer";
import Forecast from "./pages/Forecast";
import Monitoring from "./pages/Monitoring";
import Settings from "./pages/Settings";

import "./App.css";

function App() {
  // Theme settings
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("atmosync-theme") || "dark";
  });

  // Apply selected theme
  useEffect(() => {
    const root = document.documentElement;

    if (theme === "system") {
      const prefersDark = window.matchMedia(
        "(prefers-color-scheme: dark)"
      ).matches;

      root.setAttribute(
        "data-theme",
        prefersDark ? "dark" : "light"
      );
    } else {
      root.setAttribute("data-theme", theme);
    }

    localStorage.setItem("atmosync-theme", theme);
  }, [theme]);

  return (
    <BrowserRouter>
      <Routes>
        <Route
          element={
            <MainLayout
              theme={theme}
              setTheme={setTheme}
            />
          }
        >
          {/* Default route */}
          <Route
            path="/"
            element={<Navigate to="/dashboard" replace />}
          />

          {/* Main pages */}
          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          <Route
            path="/weather"
            element={<Weather />}
          />

          <Route
            path="/analytics"
            element={<Analytics />}
          />

          <Route
            path="/explorer"
            element={<Explorer />}
          />

          <Route
            path="/forecast"
            element={<Forecast />}
          />

          <Route
            path="/monitoring"
            element={<Monitoring />}
          />

          <Route
            path="/settings"
            element={<Settings theme={theme} setTheme={setTheme} />}
          />

          {/* Invalid routes */}
          <Route
            path="*"
            element={<Navigate to="/dashboard" replace />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;

