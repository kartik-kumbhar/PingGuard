import { Link } from "react-router-dom";
import { Bell, Search, Plus } from "lucide-react";

function Navbar({
  title,
  subtitle,
  showSearch,
  search,
  onSearchChange,
  openIncidents = 0,
  onAddMonitor,
}) {
  return (
    <header className="navbar">
      <div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>

      <div className="navbar-actions">
        {showSearch && (
          <div className="search-box">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search monitors..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Search monitors"
            />
          </div>
        )}

        <Link
          to="/incidents"
          className="icon-button bell-button"
          aria-label={
            openIncidents
              ? `${openIncidents} open incident${openIncidents > 1 ? "s" : ""}`
              : "Incidents"
          }
        >
          <Bell size={20} />
          {openIncidents > 0 && (
            <span className="bell-badge">{openIncidents}</span>
          )}
        </Link>

        <button className="primary-button" onClick={onAddMonitor}>
          <Plus size={18} />
          Add Monitor
        </button>
      </div>
    </header>
  );
}

export default Navbar;
