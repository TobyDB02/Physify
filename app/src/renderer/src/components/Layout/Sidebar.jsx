import { useEffect } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import "../../styles/layout.css";

function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (location.pathname !== "/simplified") {
      window.localStorage.setItem("physifyLastStandardPage", location.pathname);
    }
  }, [location.pathname]);

  function handleSimplifiedViewClick(event) {
    if (location.pathname !== "/simplified") {
      return;
    }

    event.preventDefault();

    const lastStandardPage = window.localStorage.getItem("physifyLastStandardPage") || "/";
    navigate(lastStandardPage);
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <h1>Physify</h1>
        <p>Spotify Companion</p>
      </div>

      <nav className="sidebar-nav" aria-label="Main navigation">
        <NavLink to="/" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
          Home
        </NavLink>

        <NavLink to="/search" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
          Search
        </NavLink>

        <NavLink to="/library" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
          Library
        </NavLink>

        <NavLink to="/following" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
          Following
        </NavLink>

        <NavLink to="/stats" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
          Stats
        </NavLink>

        <NavLink to="/progression" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
          Progression
        </NavLink>

        <NavLink
          to="/simplified"
          className={({ isActive }) => isActive ? "nav-link sidebar-simplified-link active" : "nav-link sidebar-simplified-link"}
          aria-label="Simplified View"
          onClick={handleSimplifiedViewClick}
        >
          <span className="sidebar-simplified-icon" aria-hidden="true">
            <span className="sidebar-simplified-icon-dot" />
          </span>
          <span className="sidebar-simplified-label">Simplified Mode</span>
          <span className="sr-only">Simplified View</span>
        </NavLink>
      </nav>
    </aside>
  );
}

export default Sidebar;