import { NavLink } from "react-router-dom";
import "../../styles/layout.css";

function Sidebar() {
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

        <NavLink to="/simplified" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
          Simplified View
        </NavLink>
      </nav>
    </aside>
  );
}

export default Sidebar;