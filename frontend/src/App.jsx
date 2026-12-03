import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import "./App.css";
import Auth from "./pages/Auth";
import { getAccessToken, getMyProfile, logoutVendor } from "./services/api";


// Custom vendor map marker
const vendorMapIcon = new L.Icon({
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});
const initialProducts = [
  { id: 1, name: "Tomatoes", category: "Vegetables", price: 30, unit: "kg", stock: 20 },
  { id: 2, name: "Onions", category: "Vegetables", price: 35, unit: "kg", stock: 15 },
  { id: 3, name: "Fresh Mangoes", category: "Fruits", price: 80, unit: "kg", stock: 12 },
  { id: 4, name: "Coriander", category: "Vegetables", price: 10, unit: "bunch", stock: 25 },
];

const initialVendors = [
  { id: 1, name: "Ramesh's Fresh Cart", category: "Vegetables", area: "Madhapur", distance: "0.5 km", products: "Tomatoes, Onions, Coriander", live: true },
  { id: 2, name: "Lakshmi Fruit Corner", category: "Fruits", area: "Hitech City", distance: "1.2 km", products: "Mangoes, Bananas, Apples", live: true },
  { id: 3, name: "Street Snacks Hub", category: "Snacks", area: "Kondapur", distance: "2 km", products: "Samosa, Mirchi Bajji", live: false },
];

function DashboardApp({ onLogout }) {
  const [page, setPage] = useState("Overview");
  const [products, setProducts] = useState(initialProducts);
  const [vendors, setVendors] = useState(initialVendors);
  const [search, setSearch] = useState("");
  const [notifications, setNotifications] = useState([
    "Welcome to VENDIGO!",
    "Your marketplace is ready."
  ]);
  const [requests, setRequests] = useState([]);
  const [productName, setProductName] = useState("");
  const [productPrice, setProductPrice] = useState("");
  const [productStock, setProductStock] = useState("");
  const [productCategory, setProductCategory] = useState("Vegetables");
  const [vendorName, setVendorName] = useState("My Vendor Cart");
  const [vendorArea, setVendorArea] = useState("Madhapur");

  const liveCount = vendors.filter(v => v.live).length;

  function notify(message) {
    setNotifications(old => [message, ...old]);
  }

  function toggleLive() {
    setVendors(old => old.map(v =>
      v.id === 1 ? { ...v, live: !v.live } : v
    ));
    const current = vendors.find(v => v.id === 1);
    notify(current?.live ? "Your cart is now offline." : "Your cart is now live!");
  }

  function addProduct(e) {
    e.preventDefault();
    if (!productName.trim() || !productPrice || !productStock) {
      alert("Please fill in all product details.");
      return;
    }

    setProducts(old => [{
      id: Date.now(),
      name: productName,
      category: productCategory,
      price: Number(productPrice),
      unit: "unit",
      stock: Number(productStock)
    }, ...old]);

    notify(`${productName} added to your inventory.`);
    setProductName("");
    setProductPrice("");
    setProductStock("");
  }

  function sendRequest(vendor) {
    const message = `Stop request sent to ${vendor.name} in ${vendor.area}.`;
    setRequests(old => [message, ...old]);
    notify(message);
  }

  const filteredVendors = vendors.filter(v =>
    `${v.name} ${v.category} ${v.area} ${v.products}`
      .toLowerCase().includes(search.toLowerCase())
  );

  const menu = [
    { name: "Overview", icon: "⌂" },
    { name: "Vendor Dashboard", icon: "▣" },
    { name: "Inventory", icon: "▤" },
    { name: "Marketplace", icon: "⌕" },
    { name: "Live Map", icon: "◎" },
    { name: "Request Stop", icon: "⚑" },
    { name: "Digital Ghanti", icon: "♧" },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">V</div>
          <div>
            <h2>VENDIGO</h2>
            <span>Markets on the move</span>
          </div>
        </div>

        <div className="menu-label">WORKSPACE</div>
        <nav>
          {menu.map(item => (
            <button
              key={item.name}
              className={`nav-item ${page === item.name ? "active" : ""}`}
              onClick={() => setPage(item.name)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.name}
              {item.name === "Digital Ghanti" && notifications.length > 0 &&
                <span className="nav-count">{notifications.length}</span>}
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

      <main className="main-area">
        <header className="topbar">
          <div>
            <span className="eyebrow">VENDIGO / WORKSPACE</span>
            <h1>{page}</h1>
          </div>
          <div className="topbar-actions">
            <button className="notification-button" onClick={() => setPage("Digital Ghanti")}>
              ♧ <span>Notifications</span>
            </button>
            <button className="auth-logout-button" onClick={onLogout}>
              Sign out
            </button>
          </div>
        </header>

        {page === "Overview" && (
          <section>
            <div className="welcome-banner">
              <div>
                <span className="banner-tag">THE MOBILE MARKETPLACE</span>
                <h2>Your marketplace.<br />Always on the move.</h2>
                <p>Discover nearby vendors, explore their products and connect with local sellers.</p>
                <button className="light-button" onClick={() => setPage("Marketplace")}>
                  Explore marketplace →
                </button>
              </div>
              <div className="banner-art">🛺</div>
            </div>

            <div className="stats-grid">
              <Stat title="Registered vendors" value={vendors.length} icon="♙" />
              <Stat title="Currently live" value={liveCount} icon="◎" />
              <Stat title="Products listed" value={products.length} icon="▤" />
              <Stat title="Stop requests" value={requests.length} icon="⚑" />
            </div>

            <div className="section-heading">
              <div><h2>Explore VENDIGO</h2><p>Everything you need in one place.</p></div>
            </div>
            <div className="feature-grid">
              <Feature icon="▣" title="Vendor Dashboard" text="Manage your mobile shop and availability." onClick={() => setPage("Vendor Dashboard")} />
              <Feature icon="▤" title="Inventory" text="Add products, prices and available stock." onClick={() => setPage("Inventory")} />
              <Feature icon="⌕" title="Marketplace" text="Find products from nearby vendors." onClick={() => setPage("Marketplace")} />
              <Feature icon="◎" title="Live Map" text="Explore vendor locations in the demo." onClick={() => setPage("Live Map")} />
            </div>
          </section>
        )}

        {page === "Vendor Dashboard" && (
          <section>
            <div className="section-heading">
              <div><h2>Welcome, vendor!</h2><p>Manage your moving store from here.</p></div>
              <span className="demo-pill">DEMO MODE</span>
            </div>
            <div className="vendor-panel">
              <div className="vendor-panel-top">
                <div className="large-avatar">🛺</div>
                <div><h2>{vendorName}</h2><p>📍 {vendorArea}, Hyderabad</p></div>
              </div>
              <div className="live-status">
                <div><strong>Store availability</strong><p>Let customers know when you are available.</p></div>
                <button className={vendors[0].live ? "live-button on" : "live-button"} onClick={toggleLive}>
                  {vendors[0].live ? "● Go Offline" : "○ Go Live"}
                </button>
              </div>
              <div className="stats-grid compact">
                <Stat title="Your products" value={products.length} icon="▤" />
                <Stat title="Stop requests" value={requests.length} icon="⚑" />
              </div>
            </div>
            <div className="section-heading"><div><h2>Vendor profile</h2><p>Manage your shop details.</p></div></div>
            <div className="form-card">
              <label>Shop / vendor name</label>
              <input value={vendorName} onChange={e => setVendorName(e.target.value)} />
              <label>Current area</label>
              <input value={vendorArea} onChange={e => setVendorArea(e.target.value)} />
              <p className="hint">Keep your shop information up to date.</p>
            </div>
          </section>
        )}

        {page === "Inventory" && (
          <section>
            <div className="section-heading"><div><h2>Manage inventory</h2><p>Add products that you are carrying today.</p></div></div>
            <form className="form-card inventory-form" onSubmit={addProduct}>
              <div className="form-title">＋ Add a product</div>
              <div className="form-grid">
                <div><label>Product name</label><input placeholder="e.g. Fresh carrots" value={productName} onChange={e => setProductName(e.target.value)} /></div>
                <div><label>Category</label><select value={productCategory} onChange={e => setProductCategory(e.target.value)}><option>Vegetables</option><option>Fruits</option><option>Snacks</option><option>Groceries</option><option>Other</option></select></div>
                <div><label>Price (₹)</label><input type="number" min="0" placeholder="Price" value={productPrice} onChange={e => setProductPrice(e.target.value)} /></div>
                <div><label>Stock quantity</label><input type="number" min="0" placeholder="Quantity" value={productStock} onChange={e => setProductStock(e.target.value)} /></div>
              </div>
              <button className="primary-button" type="submit">Add to inventory +</button>
            </form>
            <div className="table-card">
              <div className="table-heading"><h3>Your products</h3><span>{products.length} items</span></div>
              <div className="table-scroll"><table>
                <thead><tr><th>PRODUCT</th><th>CATEGORY</th><th>PRICE</th><th>STOCK</th></tr></thead>
                <tbody>{products.map(p => <tr key={p.id}><td><strong>{p.name}</strong></td><td>{p.category}</td><td>₹{p.price}/{p.unit}</td><td><span className="stock-pill">{p.stock} available</span></td></tr>)}</tbody>
              </table></div>
            </div>
          </section>
        )}

        {page === "Marketplace" && (
          <section>
            <div className="market-banner"><span>DISCOVER LOCAL SELLERS</span><h2>Find what you need.<br />From vendors near you.</h2><p>Search the demo marketplace for mobile vendors and their products.</p></div>
            <div className="search-box"><span>⌕</span><input placeholder="Search vendors, products or areas..." value={search} onChange={e => setSearch(e.target.value)} /><button onClick={() => setSearch("")}>Clear</button></div>
            <div className="results-heading"><h2>Vendors in your area</h2><span>{filteredVendors.length} results</span></div>
            <div className="vendor-grid">
              {filteredVendors.map(v => <div className="vendor-card" key={v.id}>
                <div className="vendor-card-top"><div className="vendor-emoji">🛺</div><span className={v.live ? "status live" : "status offline"}>{v.live ? "● LIVE" : "○ OFFLINE"}</span></div>
                <h3>{v.name}</h3><p className="muted">{v.category}</p>
                <div className="vendor-detail">📍 {v.area} <span>· {v.distance}</span></div>
                <p className="product-preview">{v.products}</p>
                <button className="outline-button" onClick={() => sendRequest(v)} disabled={!v.live}>{v.live ? "Request a stop →" : "Currently offline"}</button>
              </div>)}
              {filteredVendors.length === 0 && <p>No vendors found. Try another search.</p>}
            </div>
          </section>
        )}

        {page === "Live Map" && (
  <section>
    <div className="section-heading">
      <div>
        <h2>Explore vendors around Hyderabad</h2>
        <p>Find mobile vendors and see their sample locations.</p>
      </div>
      <span className="demo-pill">DEMO LOCATIONS</span>
    </div>

    <div className="map-wrapper">
      <MapContainer
        className="leaflet-map"
        center={[17.444, 78.38]}
        zoom={13}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {vendors.map((v, i) => {
          const positions = [
            [17.448, 78.391],
            [17.443, 78.377],
            [17.461, 78.356]
          ];

          return (
            <Marker
              key={v.id}
              position={positions[i] || positions[0]}
              icon={vendorMapIcon}
            >
              <Popup>
                <strong>{v.name}</strong>
                <br />
                {v.area}
                <br />
                {v.live ? "Currently live" : "Currently offline"}
                <br />
                {v.products}
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>

    <p className="map-disclaimer">
      These are illustrative sample coordinates, not vendors' actual live GPS locations.
    </p>

    <div className="vendor-grid">
      {vendors.map(v => (
        <div className="vendor-card" key={v.id}>
          <span className={v.live ? "status live" : "status offline"}>
            {v.live ? "● LIVE" : "○ OFFLINE"}
          </span>
          <h3>{v.name}</h3>
          <p>📍 {v.area}</p>
          <p className="muted">{v.distance} away (sample)</p>
        </div>
      ))}
    </div>
  </section>
)}

        {page === "Request Stop" && (
          <section>
            <div className="section-heading"><div><h2>Request a vendor to stop</h2><p>Ask a nearby mobile vendor to stop at a convenient location.</p></div></div>
            <div className="request-info"><span>⚑</span><div><h3>How Request Stop works</h3><p>Choose a vendor who is currently live and send a request to connect.</p></div></div>
            <div className="vendor-grid">
              {vendors.filter(v => v.live).map(v => <div className="vendor-card" key={v.id}><div className="vendor-emoji">🛺</div><h3>{v.name}</h3><p>📍 {v.area}</p><p className="muted">{v.products}</p><button className="primary-button full-button" onClick={() => sendRequest(v)}>Send stop request</button></div>)}
            </div>
            <div className="table-card request-history"><h3>Request activity</h3>{requests.length ? requests.map((r, i) => <p className="activity-row" key={i}>✓ {r}</p>) : <p className="muted">You haven't sent any requests yet.</p>}</div>
          </section>
        )}

        {page === "Digital Ghanti" && (
          <section>
            <div className="section-heading"><div><h2>Your notifications</h2><p>Stay updated on vendor requests and marketplace activity.</p></div><button className="outline-button" onClick={() => setNotifications([])}>Clear all</button></div>
            <div className="notification-list">
              {notifications.length ? notifications.map((n, i) => <div className="notification-card" key={i}><div className="notification-icon">♧</div><div><strong>{n}</strong><p>VENDIGO · Notification</p></div><span>New</span></div>) : <div className="empty-state">You're all caught up! No notifications right now.</div>}
            </div>
          </section>
        )}

        <footer>© 2026 VENDIGO · Connecting customers with mobile vendors.</footer>
      </main>
    </div>
  );
}

function Stat({ title, value, icon }) {
  return <div className="stat-card"><div className="stat-icon">{icon}</div><div><strong>{value}</strong><span>{title}</span></div></div>;
}

function Feature({ icon, title, text, onClick }) {
  return <button className="feature-card" onClick={onClick}><span className="feature-icon">{icon}</span><h3>{title}</h3><p>{text}</p><span className="feature-arrow">Explore →</span></button>;
}

export default App;




// =====================================
// VENDIGO AUTHENTICATION GATE
// =====================================

function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    async function restoreSession() {
      if (!getAccessToken()) {
        setCheckingSession(false);
        return;
      }

      try {
        await getMyProfile();
        setAuthenticated(true);
      } catch {
        await logoutVendor().catch(() => {});
        setAuthenticated(false);
      } finally {
        setCheckingSession(false);
      }
    }

    restoreSession();
  }, []);

  async function handleLogout() {
    try {
      await logoutVendor();
    } catch (error) {
      console.error("Logout request failed:", error);
    }

    setAuthenticated(false);
  }

  if (checkingSession) {
    return (
      <div className="auth-loading">
        <div className="auth-brand-icon">V</div>
        <p>Preparing your VENDIGO workspace...</p>
      </div>
    );
  }

  if (!authenticated) {
    return <Auth onAuthenticated={() => setAuthenticated(true)} />;
  }

  return <DashboardApp onLogout={handleLogout} />;
}

