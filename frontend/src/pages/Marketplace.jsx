import { useState } from "react";
import QueryBoundary from "../components/QueryBoundary";
import { useSendStopRequest } from "../features/stops/hooks";
import { useVendors } from "../features/vendors/hooks";
import { distanceLabel } from "../lib/distance";
import { vendorPosition } from "../lib/position";
import { getErrorMessage } from "../lib/errors";

export default function Marketplace() {
  const vendors = useVendors();
  const sendRequest = useSendStopRequest();
  const [search, setSearch] = useState("");

  const filteredVendors = (vendors.data ?? []).filter((v) =>
    `${v.name} ${v.category} ${v.area} ${v.products}`.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <section>
      <div className="market-banner">
        <span>DISCOVER LOCAL SELLERS</span>
        <h2>
          Find what you need.
          <br />
          From vendors near you.
        </h2>
        <p>Search the demo marketplace for mobile vendors and their products.</p>
      </div>
      <div className="search-box">
        <span aria-hidden="true">⌕</span>
        <input
          aria-label="Search vendors, products or areas"
          placeholder="Search vendors, products or areas..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button onClick={() => setSearch("")}>Clear</button>
      </div>
      {sendRequest.isError && (
        <p className="auth-error" role="alert">
          {getErrorMessage(sendRequest.error)}
        </p>
      )}
      <QueryBoundary queries={[vendors]}>
        <div className="results-heading">
          <h2>Vendors in your area</h2>
          <span>{filteredVendors.length} results</span>
        </div>
        <div className="vendor-grid">
          {filteredVendors.map((v) => (
            <div className="vendor-card" key={v.id}>
              <div className="vendor-card-top">
                <div className="vendor-emoji" aria-hidden="true">
                  🛺
                </div>
                <span className={v.live ? "status live" : "status offline"}>{v.live ? "● LIVE" : "○ OFFLINE"}</span>
              </div>
              <h3>{v.name}</h3>
              <p className="muted">{v.category}</p>
              <div className="vendor-detail">
                📍 {v.area} <span>· {distanceLabel(...vendorPosition(v))}</span>
              </div>
              <p className="product-preview">{v.products}</p>
              <button
                className="outline-button"
                onClick={() => sendRequest.mutate(v.id)}
                disabled={!v.live || sendRequest.isPending}
              >
                {v.live ? "Request a stop →" : "Currently offline"}
              </button>
            </div>
          ))}
          {filteredVendors.length === 0 && <p>No vendors found. Try another search.</p>}
        </div>
      </QueryBoundary>
    </section>
  );
}
