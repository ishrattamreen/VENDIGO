import { useState } from "react";
import QueryBoundary from "../components/QueryBoundary";
import Stat from "../components/Stat";
import { useAuth } from "../features/auth/useAuth";
import { useInventory } from "../features/inventory/hooks";
import { useStopRequests } from "../features/stops/hooks";
import { useSetLive, useUpdateMyVendor } from "../features/vendors/hooks";
import { getErrorMessage } from "../lib/errors";
import { useAutosave } from "../lib/useAutosave";

export default function VendorDashboard() {
  const { vendor } = useAuth();
  const products = useInventory();
  const requests = useStopRequests();
  const setLive = useSetLive();
  const updateVendor = useUpdateMyVendor();

  const [vendorName, setVendorName] = useState(vendor.name);
  const [vendorArea, setVendorArea] = useState(vendor.area);
  useAutosave({ name: vendorName, area: vendorArea }, { name: vendor.name, area: vendor.area }, updateVendor.mutate);

  return (
    <QueryBoundary queries={[products, requests]}>
      <section>
        <div className="section-heading">
          <div>
            <h2>Welcome, vendor!</h2>
            <p>Manage your moving store from here.</p>
          </div>
          <span className="demo-pill">DEMO MODE</span>
        </div>
        <div className="vendor-panel">
          <div className="vendor-panel-top">
            <div className="large-avatar" aria-hidden="true">
              🛺
            </div>
            <div>
              <h2>{vendorName}</h2>
              <p>📍 {vendorArea}, Hyderabad</p>
            </div>
          </div>
          <div className="live-status">
            <div>
              <strong>Store availability</strong>
              <p>Let customers know when you are available.</p>
            </div>
            <button
              className={vendor.live ? "live-button on" : "live-button"}
              disabled={setLive.isPending}
              aria-pressed={vendor.live}
              onClick={() => setLive.mutate(!vendor.live)}
            >
              {vendor.live ? "● Go Offline" : "○ Go Live"}
            </button>
          </div>
          {setLive.isError && (
            <p className="auth-error" role="alert">
              {getErrorMessage(setLive.error)}
            </p>
          )}
          <div className="stats-grid compact">
            <Stat title="Your products" value={products.data.length} icon="▤" />
            <Stat title="Stop requests" value={requests.data.length} icon="⚑" />
          </div>
        </div>
        <div className="section-heading">
          <div>
            <h2>Vendor profile</h2>
            <p>Manage your shop details.</p>
          </div>
        </div>
        <div className="form-card">
          <label htmlFor="vendor-name">Shop / vendor name</label>
          <input id="vendor-name" value={vendorName} onChange={(e) => setVendorName(e.target.value)} />
          <label htmlFor="vendor-area">Current area</label>
          <input id="vendor-area" value={vendorArea} onChange={(e) => setVendorArea(e.target.value)} />
          {updateVendor.isError && (
            <p className="auth-error" role="alert">
              {getErrorMessage(updateVendor.error)}
            </p>
          )}
          <p className="hint">Keep your shop information up to date.</p>
        </div>
      </section>
    </QueryBoundary>
  );
}
