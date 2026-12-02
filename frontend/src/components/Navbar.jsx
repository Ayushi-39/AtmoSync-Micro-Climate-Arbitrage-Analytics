
import { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  CloudSun,
  LayoutDashboard,
  Cloud,
  ChartNoAxesCombined,
  Building2,
  CalendarDays,
  Activity,
  Settings,
  Menu,
  X,
  Sun,
  Moon,
  Monitor
} from "lucide-react";

const navigation = [
  { name: "Overview", path: "/dashboard", icon: LayoutDashboard },
  { name: "Weather", path: "/weather", icon: Cloud },
  { name: "Analytics", path: "/analytics", icon: ChartNoAxesCombined },
  { name: "3D Explorer", path: "/explorer", icon: Building2 },
  { name: "Forecast", path: "/forecast", icon: CalendarDays },
  { name: "Monitoring", path: "/monitoring", icon: Activity },
  { name: "Settings", path: "/settings", icon: Settings }
];

function Navbar({ theme, setTheme }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="atmo-navbar">
      <div className="atmo-nav-inner">

        <NavLink to="/dashboard" className="atmo-brand">
          <span className="atmo-brand-icon">
            <CloudSun size={25} />
          </span>

          <span>
            <strong>AtmoSync</strong>
            <small>CLIMATE INTELLIGENCE</small>
          </span>
        </NavLink>

        <button
          className="atmo-mobile-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        <nav className={`atmo-nav-links ${menuOpen ? "open" : ""}`}>
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `atmo-nav-link ${isActive ? "active" : ""}`
                }
              >
                <Icon size={16} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="atmo-nav-actions">
          <div className="atmo-theme-control">
            <Sun size={15} />

            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              aria-label="Select theme"
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="system">System</option>
            </select>

            <Moon size={15} />
          </div>

          <div className="atmo-status">
            <span className="atmo-status-dot"></span>
            System Online
          </div>
        </div>

      </div>
    </header>
  );
}

export default Navbar;
