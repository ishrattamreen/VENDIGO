import "leaflet/dist/leaflet.css";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import QueryBoundary from "../components/QueryBoundary";
import { MAP_CENTER, MAP_ZOOM } from "../config/map";
import { vendorMapIcon } from "../features/map/leafletIcon";
import { useVendors } from "../features/vendors/hooks";
import { distanceLabel } from "../lib/distance";
import { vendorPosition } from "../lib/position";

export default function LiveMap() {
  const vendors = useVendors();

  return (
    <section>
      <div className="section-heading">
        <div>
          <h2>Explore vendors around Hyderabad</h2>
          <p>Find mobile vendors and see their sample locations.</p>
        </div>
        <span className="demo-pill">DEMO LOCATIONS</span>
      </div>

      <QueryBoundary queries={[vendors]}>
        <div className="map-wrapper" role="region" aria-label="Map of vendors">
          <MapContainer className="leaflet-map" center={MAP_CENTER} zoom={MAP_ZOOM} scrollWheelZoom={true}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {vendors.data.map((v) => (
              <Marker key={v.id} position={vendorPosition(v)} icon={vendorMapIcon}>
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
            ))}
          </MapContainer>
        </div>

        <p className="map-disclaimer">
          These are illustrative sample coordinates, not vendors' actual live GPS locations.
        </p>

        <div className="vendor-grid">
          {vendors.data.map((v) => (
            <div className="vendor-card" key={v.id}>
              <span className={v.live ? "status live" : "status offline"}>{v.live ? "● LIVE" : "○ OFFLINE"}</span>
              <h3>{v.name}</h3>
              <p>📍 {v.area}</p>
              <p className="muted">{distanceLabel(...vendorPosition(v))} away (sample)</p>
            </div>
          ))}
        </div>
      </QueryBoundary>
    </section>
  );
}
