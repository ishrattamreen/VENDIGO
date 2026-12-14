import { useNavigate } from "react-router-dom";
import { PATHS } from "../app/navigation";
import Feature from "../components/Feature";
import QueryBoundary from "../components/QueryBoundary";
import Stat from "../components/Stat";
import { useInventory } from "../features/inventory/hooks";
import { useStopRequests } from "../features/stops/hooks";
import { useVendors } from "../features/vendors/hooks";

export default function Overview() {
  const navigate = useNavigate();
  const vendors = useVendors();
  const products = useInventory();
  const requests = useStopRequests();

  return (
    <QueryBoundary queries={[vendors, products, requests]}>
      <section>
        <div className="welcome-banner">
          <div>
            <span className="banner-tag">THE MOBILE MARKETPLACE</span>
            <h2>
              Your marketplace.
              <br />
              Always on the move.
            </h2>
            <p>Discover nearby vendors, explore their products and connect with local sellers.</p>
            <button className="light-button" onClick={() => navigate(PATHS.marketplace)}>
              Explore marketplace →
            </button>
          </div>
          <div className="banner-art" aria-hidden="true">
            🛺
          </div>
        </div>

        <div className="stats-grid">
          <Stat title="Registered vendors" value={vendors.data.length} icon="♙" />
          <Stat title="Currently live" value={vendors.data.filter((v) => v.live).length} icon="◎" />
          <Stat title="Products listed" value={products.data.length} icon="▤" />
          <Stat title="Stop requests" value={requests.data.length} icon="⚑" />
        </div>

        <div className="section-heading">
          <div>
            <h2>Explore VENDIGO</h2>
            <p>Everything you need in one place.</p>
          </div>
        </div>
        <div className="feature-grid">
          <Feature
            icon="▣"
            title="Vendor Dashboard"
            text="Manage your mobile shop and availability."
            onClick={() => navigate(PATHS.vendorDashboard)}
          />
          <Feature
            icon="▤"
            title="Inventory"
            text="Add products, prices and available stock."
            onClick={() => navigate(PATHS.inventory)}
          />
          <Feature
            icon="⌕"
            title="Marketplace"
            text="Find products from nearby vendors."
            onClick={() => navigate(PATHS.marketplace)}
          />
          <Feature
            icon="◎"
            title="Live Map"
            text="Explore vendor locations in the demo."
            onClick={() => navigate(PATHS.liveMap)}
          />
        </div>
      </section>
    </QueryBoundary>
  );
}
