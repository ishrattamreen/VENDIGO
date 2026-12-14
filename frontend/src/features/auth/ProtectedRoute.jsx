import { Navigate, Outlet, useLocation } from "react-router-dom";
import { PATHS } from "../../app/navigation";
import { useAuth } from "./useAuth";

export default function ProtectedRoute() {
  const { status, retry } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return (
      <div className="auth-loading" role="status">
        <div className="auth-brand-icon">V</div>
        <p>Preparing your VENDIGO workspace...</p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="auth-loading" role="alert">
        <div className="auth-brand-icon">V</div>
        <p>We couldn't load your account.</p>
        <button className="primary-button" onClick={() => retry()}>
          Try again
        </button>
      </div>
    );
  }

  if (status !== "authenticated") {
    return <Navigate to={PATHS.login} replace state={{ from: location }} />;
  }
  return <Outlet />;
}
