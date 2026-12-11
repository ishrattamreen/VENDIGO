import QueryBoundary from "../components/QueryBoundary";
import { useClearNotifications, useNotifications } from "../features/notifications/hooks";

export default function Notifications() {
  const notifications = useNotifications();
  const clearAll = useClearNotifications();

  return (
    <section>
      <div className="section-heading">
        <div>
          <h2>Your notifications</h2>
          <p>Stay updated on vendor requests and marketplace activity.</p>
        </div>
        <button className="outline-button" onClick={() => clearAll.mutate()} disabled={clearAll.isPending}>
          Clear all
        </button>
      </div>
      <QueryBoundary queries={[notifications]}>
        <div className="notification-list">
          {notifications.data.length ? (
            notifications.data.map((n) => (
              <div className="notification-card" key={n.id}>
                <div className="notification-icon" aria-hidden="true">
                  ♧
                </div>
                <div>
                  <strong>{n.message}</strong>
                  <p>VENDIGO · Notification</p>
                </div>
                <span>New</span>
              </div>
            ))
          ) : (
            <div className="empty-state">You're all caught up! No notifications right now.</div>
          )}
        </div>
      </QueryBoundary>
    </section>
  );
}
