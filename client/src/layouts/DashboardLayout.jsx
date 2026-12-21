import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import AddMonitorModal from "../components/AddMonitorModal";
import useMonitors from "../hooks/useMonitors";

const PAGE_INFO = {
  "/": { title: "Dashboard", subtitle: "Monitor your websites and APIs." },
  "/monitors": {
    title: "Monitors",
    subtitle: "Manage and track your websites.",
  },
  "/incidents": {
    title: "Incidents",
    subtitle: "Every outage detected on your monitors.",
  },
  "/settings": {
    title: "Settings",
    subtitle: "Choose how and when you get alerted.",
  },
};

function DashboardLayout() {
  const { pathname } = useLocation();
  const data = useMonitors();

  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null); // null | { monitor: null } add | { monitor } edit

  const page = PAGE_INFO[pathname] || PAGE_INFO["/"];
  const showSearch = pathname === "/monitors";

  const handleSubmit = async (payload) => {
    if (modal?.monitor) {
      await data.updateMonitor(modal.monitor._id, payload);
    } else {
      await data.addMonitor(payload);
    }

    setModal(null);
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <Navbar
          title={page.title}
          subtitle={page.subtitle}
          showSearch={showSearch}
          search={search}
          onSearchChange={setSearch}
          openIncidents={data.openIncidents}
          onAddMonitor={() => setModal({ monitor: null })}
        />

        <div className="dashboard-content">
          <Outlet
            context={{
              ...data,
              search,
              openAdd: () => setModal({ monitor: null }),
              openEdit: (monitor) => setModal({ monitor }),
            }}
          />
        </div>
      </main>

      {modal && (
        <AddMonitorModal
          monitor={modal.monitor}
          onClose={() => setModal(null)}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
}

export default DashboardLayout;
