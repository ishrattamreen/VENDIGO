import QueryBoundary from "../components/QueryBoundary";
import { stopRequestMessage, useSendStopRequest, useStopRequests } from "../features/stops/hooks";
import { useVendors } from "../features/vendors/hooks";
import { getErrorMessage } from "../lib/errors";

export default function RequestStop() {
  const vendors = useVendors();
  const requests = useStopRequests();
  const sendRequest = useSendStopRequest();

  return (
    <section>
      <div className="section-heading">
        <div>
          <h2>Request a vendor to stop</h2>
          <p>Ask a nearby mobile vendor to stop at a convenient location.</p>
        </div>
      </div>
      <div className="request-info">
        <span aria-hidden="true">⚑</span>
        <div>
          <h3>How Request Stop works</h3>
          <p>Choose a vendor who is currently live and send a request to connect.</p>
        </div>
      </div>
      {sendRequest.isError && (
        <p className="auth-error" role="alert">
          {getErrorMessage(sendRequest.error)}
        </p>
      )}
      <QueryBoundary queries={[vendors, requests]}>
        <div className="vendor-grid">
          {vendors.data
            .filter((v) => v.live)
            .map((v) => (
              <div className="vendor-card" key={v.id}>
                <div className="vendor-emoji" aria-hidden="true">
                  🛺
                </div>
                <h3>{v.name}</h3>
                <p>📍 {v.area}</p>
                <p className="muted">{v.products}</p>
                <button
                  className="primary-button full-button"
                  onClick={() => sendRequest.mutate(v.id)}
                  disabled={sendRequest.isPending}
                >
                  Send stop request
                </button>
              </div>
            ))}
        </div>
        <div className="table-card request-history">
          <h3>Request activity</h3>
          {requests.data.length ? (
            requests.data.map((r) => (
              <p className="activity-row" key={r.id}>
                ✓ {stopRequestMessage(r)}
              </p>
            ))
          ) : (
            <p className="muted">You haven't sent any requests yet.</p>
          )}
        </div>
      </QueryBoundary>
    </section>
  );
}
