import { Navigate, useLocation } from "react-router-dom";
import { Loader2, ShieldCheck } from "lucide-react";

import { useAuth } from "../context/AuthContext";

function FullPageLoader() {
  return (
    <div className="fullpage-center">
      <Loader2 size={30} className="spin" />
    </div>
  );
}

export function ProtectedRoute({ children }) {
  const { user, loading, authError, retry } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageLoader />;

  if (!user && authError) {
    return (
      <div className="fullpage-center">
        <div className="connection-error">
          <ShieldCheck size={34} />
          <h2>Can't reach PingGuard</h2>
          <p>{authError}</p>
          <button className="primary-button" onClick={retry}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}

export function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) return <FullPageLoader />;
  if (user) return <Navigate to="/" replace />;

  return children;
}
