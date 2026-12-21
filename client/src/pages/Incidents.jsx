import { useEffect, useState } from "react";
import { CheckCircle, Loader2 } from "lucide-react";

import api from "../services/api";
import {
  formatDateTime,
  formatDuration,
  getErrorMessage,
} from "../utils/format";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "resolved", label: "Resolved" },
];

const PAGE_SIZE = 10;

function Incidents() {
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);

    api
      .get("/incidents", { params: { status, page, limit: PAGE_SIZE } })
      .then((response) => {
        if (cancelled) return;
        setData(response.data);
        setError("");
      })
      .catch((err) => {
        if (!cancelled)
          setError(getErrorMessage(err, "Unable to load incidents."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [status, page]);

  const incidents = data?.incidents || [];
  const totalPages = data?.pagination?.totalPages || 1;

  return (
    <>
      <div className="section-header">
        <div>
          <h2>Incident History</h2>
          <p>
            An incident opens when a monitor reaches your failure threshold.
          </p>
        </div>

        <div className="filter-tabs" role="tablist">
          {FILTERS.map((filter) => (
            <button
              key={filter.value}
              role="tab"
              aria-selected={status === filter.value}
              className={status === filter.value ? "active" : ""}
              onClick={() => {
                setStatus(filter.value);
                setPage(1);
              }}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="banner error">{error}</div>}

      {loading && !data ? (
        <div className="page-loading">
          <Loader2 size={28} className="spin" />
          Loading incidents…
        </div>
      ) : incidents.length === 0 && !error ? (
        <div className="empty-state">
          <CheckCircle size={35} />

          <h3>{status === "open" ? "No open incidents" : "No incidents"}</h3>

          <p>Great news — nothing has gone down.</p>
        </div>
      ) : (
        <div className={`table-card${loading ? " refreshing" : ""}`}>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Monitor</th>
                  <th>Status</th>
                  <th>Started</th>
                  <th>Duration</th>
                  <th>Failed checks</th>
                  <th>Last error</th>
                </tr>
              </thead>

              <tbody>
                {incidents.map((incident) => {
                  const monitor = incident.monitorId;
                  const open = !incident.resolvedAt;

                  const duration = open
                    // eslint-disable-next-line react-hooks/purity
                    ? Date.now() - new Date(incident.startedAt).getTime()
                    : incident.durationMs;

                  return (
                    <tr key={incident._id}>
                      <td>
                        <strong>{monitor?.name || "Deleted monitor"}</strong>
                        {monitor?.url && <small>{monitor.url}</small>}
                      </td>

                      <td>
                        <span
                          className={`status-badge ${open ? "down" : "up"}`}
                        >
                          <span className="status-dot"></span>
                          {open ? "Open" : "Resolved"}
                        </span>
                      </td>

                      <td>{formatDateTime(incident.startedAt)}</td>

                      <td>
                        {formatDuration(duration)}
                        {open && <small>ongoing</small>}
                      </td>

                      <td>{incident.failureCount}</td>

                      <td className="error-cell">
                        {incident.lastError || "--"}
                        {incident.lastStatusCode && (
                          <small>HTTP {incident.lastStatusCode}</small>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="pagination">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>

              <span>
                Page {page} of {totalPages}
              </span>

              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}

export default Incidents;
