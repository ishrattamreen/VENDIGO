import { Suspense, useEffect, useRef } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { NAV_ITEMS, PATHS } from "../app/navigation";
import { useAuth } from "../features/auth/useAuth";
import { useNotifications } from "../features/notifications/hooks";

export default function AppLayout() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const notificationCount = useNotifications().data?.length ?? 0;
  const title = NAV_ITEMS.find((item) => item.path === pathname)?.name ?? "Page not found";
  const mainRef = useRef(null);

  // Single-page apps do not reload, so tell the browser and screen readers that the page changed.
  useEffect(() => {
    document.title = `${title} · VENDIGO`;
    mainRef.current?.focus({ preventScroll: true });
  }, [title]);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">V</div>
          <div>
            <h2>VENDIGO</h2>
            <span>Markets on the move</span>
          </div>
        </div>

        <div className="menu-label">WORKSPACE</div>
        <nav aria-label="Main">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${pathname === item.path ? "active" : ""}`}
              aria-current={pathname === item.path ? "page" : undefined}
              onClick={() => navigate(item.path)}
            >
              <span className="nav-icon" aria-hidden="true">
                {item.icon}
              </span>
              {item.name}
              {item.path === PATHS.notifications && notificationCount > 0 && (
                <span className="nav-count">{notificationCount}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile-avatar">V</div>
          <div>
            <strong>Vendor Account</strong>
            <span>Vendor workspace</span>
          </div>
        </div>
      </aside>

      <main className="main-area" id="main" ref={mainRef} tabIndex={-1}>
        <header className="topbar">
          <div>
            <span className="eyebrow">VENDIGO / WORKSPACE</span>
            <h1>{title}</h1>
          </div>
          <div className="topbar-actions">
            <button className="notification-button" onClick={() => navigate(PATHS.notifications)}>
              ♧ <span>Notifications</span>
            </button>
            <button className="auth-logout-button" onClick={signOut}>
              Sign out
            </button>
          </div>
        </header>

        <Suspense
          fallback={
            <div className="empty-state" role="status">
              Loading...
            </div>
          }
        >
          <Outlet />
        </Suspense>

        <footer>© 2026 VENDIGO · Connecting customers with mobile vendors.</footer>
      </main>
    </div>
  );
}
