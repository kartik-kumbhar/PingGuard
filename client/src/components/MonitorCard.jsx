import { useEffect, useRef, useState } from "react";
import { ExternalLink, MoreHorizontal, Pencil, Trash2 } from "lucide-react";

import { timeAgo } from "../utils/format";

function MonitorCard({ monitor, stats, onEdit, onDelete }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const close = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    const onKey = (event) => event.key === "Escape" && setMenuOpen(false);

    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const pending = monitor.status === "unknown" && !monitor.lastCheckedAt;
  const statusLabel = pending ? "Pending" : monitor.status;

  const response =
    stats?.averageResponseMs != null ? `${stats.averageResponseMs} ms` : "--";

  const uptime =
    stats?.uptimePercentage != null ? `${stats.uptimePercentage}%` : "--";

  return (
    <div className="monitor-card">
      <div className="monitor-main">
        <div className="monitor-icon">🌐</div>

        <div className="monitor-info">
          <h3>{monitor.name}</h3>

          <a href={monitor.url} target="_blank" rel="noreferrer">
            <span>{monitor.url}</span>
            <ExternalLink size={13} />
          </a>
        </div>
      </div>

      <div className="monitor-metrics">
        <div>
          <p>Status</p>

          <span className={`status-badge ${monitor.status}`}>
            <span className="status-dot"></span>
            {statusLabel}
          </span>
        </div>

        <div>
          <p>Avg. response (24h)</p>
          <strong>{response}</strong>
        </div>

        <div>
          <p>Uptime (24h)</p>
          <strong>{uptime}</strong>
        </div>

        <div>
          <p>Last check</p>
          <strong>{timeAgo(monitor.lastCheckedAt)}</strong>
        </div>
      </div>

      <div className="more-wrapper" ref={menuRef}>
        <button
          className="more-button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={`Actions for ${monitor.name}`}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
        >
          <MoreHorizontal size={20} />
        </button>

        {menuOpen && (
          <div className="card-menu" role="menu">
            <button
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                onEdit(monitor);
              }}
            >
              <Pencil size={15} /> Edit
            </button>

            <button
              role="menuitem"
              className="danger"
              onClick={() => {
                setMenuOpen(false);
                onDelete(monitor);
              }}
            >
              <Trash2 size={15} /> Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default MonitorCard;
