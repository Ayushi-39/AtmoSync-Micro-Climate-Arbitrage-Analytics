
import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar";

function MainLayout({ theme, setTheme }) {
  return (
    <div className="atmosync-app">
      <Navbar theme={theme} setTheme={setTheme} />

      <main className="atmo-page-shell">
        <Outlet />
      </main>

      <footer className="atmo-footer">
        <p>© 2026 AtmoSync — Urban & Micro-Climate Intelligence</p>
        <span>Powered by Open-Meteo API</span>
      </footer>
    </div>
  );
}

export default MainLayout;
