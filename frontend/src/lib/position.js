import { SAMPLE_POSITIONS } from "../config/map";

/**
 * Where to draw a vendor. Vendors with stored coordinates use them; others get one of the
 * sample positions, chosen from their id so every page agrees on where they are.
 */
export function vendorPosition(vendor) {
  if (vendor.lat != null && vendor.lng != null) return [vendor.lat, vendor.lng];
  const hash = [...String(vendor.id)].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return SAMPLE_POSITIONS[hash % SAMPLE_POSITIONS.length];
}
