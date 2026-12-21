import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Globe,
  Activity,
  Settings,
  ShieldCheck,
  LogOut,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

const linkClass = ({ isActive }) => `sidebar-link${isActive ? " active" : ""}`;

function Sidebar() {
  const { user, logout } = useAuth();

  const initial = (user?.email || "?").charAt(0).toUpperCase();

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">
          <ShieldCheck size={25} />
        </div>

        <h2>PingGuard</h2>
      </div>

      <div className="sidebar-section">
        <p className="sidebar-label">OVERVIEW</p>

        <nav>
          <NavLink to="/" end className={linkClass}>
            <LayoutDashboard size={19} />
            <span>Dashboard</span>
          </NavLink>

          <NavLink to="/monitors" className={linkClass}>
            <Globe size={19} />
            <span>Monitors</span>
          </NavLink>

          <NavLink to="/incidents" className={linkClass}>
            <Activity size={19} />
            <span>Incidents</span>
          </NavLink>
        </nav>
      </div>

      <div className="sidebar-section">
        <p className="sidebar-label">PREFERENCES</p>

        <nav>
          <NavLink to="/settings" className={linkClass}>
            <Settings size={19} />
            <span>Settings</span>
          </NavLink>
        </nav>
      </div>

      <div className="sidebar-bottom">
        <div className="sidebar-user">
          <div className="user-avatar">{initial}</div>

          <div className="sidebar-user-info">
            <h4>My Account</h4>
            <p title={user?.email}>{user?.email}</p>
          </div>

          <button
            type="button"
            className="logout-button"
            onClick={logout}
            aria-label="Log out"
            title="Log out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
