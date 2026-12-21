import { Link, useOutletContext } from "react-router-dom";
import {
  Globe,
  CheckCircle,
  XCircle,
  Activity,
  RefreshCw,
  Loader2,
} from "lucide-react";

import StatCard from "../components/StatCard";
import ResponseChart from "../components/ResponseChart";
import { useAuth } from "../context/AuthContext";

function Dashboard() {
  const { monitors, stats, loading, error, lastUpdated, refresh } =
    useOutletContext();

  const { user } = useAuth();

  const total = monitors.length;
  const up = monitors.filter((m) => m.status === "up").length;
  const down = monitors.filter((m) => m.status === "down").length;

  const uptimes = monitors
    .map((m) => stats[m._id])
    .filter((s) => s && s.uptimePercentage != null)
    .map((s) => s.uptimePercentage);

  const availability = uptimes.length
    ? `${(uptimes.reduce((a, b) => a + b, 0) / uptimes.length).toFixed(2)}%`
    : "--";

  const name = user?.organization;

  if (loading) {
    return (
      <div className="page-loading">
        <Loader2 size={28} className="spin" />
        Loading your monitors…
      </div>
    );
  }

  return (
    <>
      <div className="welcome-section">
        <div>
          <h1>Welcome back{name ? `, ${name}` : ""}!</h1>
          <p>Here's what's happening with your websites.</p>
        </div>

        <span className="live-indicator">
          <span></span>
          {lastUpdated
            ? `Updated ${lastUpdated.toLocaleTimeString()}`
            : "Monitoring overview"}

          <button
            className="refresh-button"
            onClick={refresh}
            aria-label="Refresh now"
            title="Refresh now"
          >
            <RefreshCw size={14} />
          </button>
        </span>
      </div>

      {error && (
        <div className="banner error">
          {error}
          <button onClick={refresh} className="banner-action">
            Retry
          </button>
        </div>
      )}

      <div className="stats-grid">
        <StatCard
          title="Total Monitors"
          value={total}
          description="Websites being monitored"
          icon={<Globe />}
          color="purple"
        />

        <StatCard
          title="Operational"
          value={up}
          description="Currently online"
          icon={<CheckCircle />}
          color="green"
        />

        <StatCard
          title="Downtime"
          value={down}
          description="Currently offline"
          icon={<XCircle />}
          color="red"
        />

        <StatCard
          title="Availability"
          value={availability}
          description="Average uptime, last 24 hours"
          icon={<Activity />}
          color="blue"
        />
      </div>

      <ResponseChart monitors={monitors} />

      <div className="section-header">
        <div>
          <h2>
            {total} monitor{total === 1 ? "" : "s"}
          </h2>
          <p>Add, edit or delete them on the Monitors page.</p>
        </div>

        <Link to="/monitors" className="primary-button">
          View all monitors
        </Link>
      </div>
    </>
  );
}

export default Dashboard;
