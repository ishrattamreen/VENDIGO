import { formatDistance } from "../lib/geo";

export default function VendorCard({ vendor, onRequest, pending, sent }) {
  return (
    <div className="vendor-card">
      <div className="vendor-card-top">
        <div className="vendor-emoji" aria-hidden="true">
          🛺
        </div>
        <span className={vendor.live ? "status live" : "status offline"}>{vendor.live ? "Live" : "Offline"}</span>
      </div>
      <h3>{vendor.name}</h3>
      <p className="muted">{vendor.category}</p>
      <div className="vendor-detail">
        {vendor.area} {vendor.distanceM != null && <span>· {formatDistance(vendor.distanceM)}</span>}
      </div>
      {vendor.products && <p className="product-preview">{vendor.products}</p>}
      {onRequest && (
        <button
          className="outline-button"
          onClick={() => onRequest(vendor.id)}
          disabled={!vendor.live || pending || sent}
        >
          {sent ? "Request sent" : vendor.live ? "Request a stop" : "Offline"}
        </button>
      )}
    </div>
  );
}
