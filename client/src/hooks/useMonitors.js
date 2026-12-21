import { useCallback, useEffect, useRef, useState } from "react";

import api from "../services/api";
import { getErrorMessage } from "../utils/format";

const POLL_INTERVAL_MS = 30_000;

export default function useMonitors() {
  const [monitors, setMonitors] = useState([]);
  const [stats, setStats] = useState({});
  const [openIncidents, setOpenIncidents] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const mounted = useRef(true);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/monitors");
      const list = data.monitors || [];

      const [statResults, incidentResult] = await Promise.all([
        Promise.allSettled(
          list.map((m) => api.get(`/monitors/${m._id}/stats`)),
        ),
        api
          .get("/incidents", { params: { status: "open", limit: 1 } })
          .catch(() => null),
      ]);

      const nextStats = {};

      statResults.forEach((result, index) => {
        if (result.status === "fulfilled") {
          nextStats[list[index]._id] = result.value.data.statistics;
        }
      });

      if (!mounted.current) return;

      setMonitors(list);
      setStats(nextStats);
      setOpenIncidents(incidentResult?.data?.pagination?.total ?? 0);
      setError("");
      setLastUpdated(new Date());
    } catch (err) {
      if (mounted.current) {
        setError(getErrorMessage(err, "Unable to load your monitors."));
      }
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();

    const timer = setInterval(load, POLL_INTERVAL_MS);

    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };

    document.addEventListener("visibilitychange", onVisible);

    return () => {
      mounted.current = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  const addMonitor = async (payload) => {
    const { data } = await api.post("/monitors", payload);
    await load();
    return data.monitor;
  };

  const updateMonitor = async (id, changes) => {
    const { data } = await api.patch(`/monitors/${id}`, changes);
    await load();
    return data.monitor;
  };

  const removeMonitor = async (id) => {
    await api.delete(`/monitors/${id}`);
    await load();
  };

  return {
    monitors,
    stats,
    openIncidents,
    loading,
    error,
    lastUpdated,
    refresh: load,
    addMonitor,
    updateMonitor,
    removeMonitor,
  };
}
