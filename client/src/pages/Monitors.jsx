import { useOutletContext } from "react-router-dom";
import { Globe, Loader2 } from "lucide-react";
import { toast } from "react-toastify";

import MonitorCard from "../components/MonitorCard";
import { getErrorMessage } from "../utils/format";

function Monitors() {
  const {
    monitors,
    stats,
    loading,
    error,
    refresh,
    removeMonitor,
    search,
    openAdd,
    openEdit,
  } = useOutletContext();

  const handleDelete = async (monitor) => {
    if (
      !window.confirm(
        `Delete "${monitor.name}"? Its check history and incidents will be removed too.`,
      )
    ) {
      return;
    }

    try {
      await removeMonitor(monitor._id);
      toast.success("Monitor deleted successfully.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to delete the monitor."));
    }
  };

  const query = search.trim().toLowerCase();

  const visible = query
    ? monitors.filter(
        (m) =>
          m.name.toLowerCase().includes(query) ||
          m.url.toLowerCase().includes(query),
      )
    : monitors;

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
      {error && (
        <div className="banner error">
          {error}
          <button onClick={refresh} className="banner-action">
            Retry
          </button>
        </div>
      )}

      <div className="monitor-list">
        {visible.map((monitor) => (
          <MonitorCard
            key={monitor._id}
            monitor={monitor}
            stats={stats[monitor._id]}
            onEdit={openEdit}
            onDelete={handleDelete}
          />
        ))}

        {monitors.length === 0 && !error && (
          <div className="empty-state">
            <Globe size={35} />
            <h3>No monitors yet</h3>
            <p>Add your first website to start monitoring.</p>
            <button
              className="primary-button"
              style={{ margin: "16px auto 0" }}
              onClick={openAdd}
            >
              Add Monitor
            </button>
          </div>
        )}

        {monitors.length > 0 && visible.length === 0 && (
          <div className="empty-state">
            <h3>No matching monitors</h3>
            <p>Nothing matches “{search}”.</p>
          </div>
        )}
      </div>
    </>
  );
}

export default Monitors;