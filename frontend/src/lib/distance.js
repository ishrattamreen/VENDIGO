import { MAP_CENTER } from "../config/map";

/** Rough straight-line distance from the map centre, formatted like "0.5 km" or "2 km". */
export function distanceLabel(lat, lng) {
  if (lat == null || lng == null) return "";
  const rad = (d) => (d * Math.PI) / 180;
  const [cLat, cLng] = MAP_CENTER;
  const a =
    Math.sin(rad(lat - cLat) / 2) ** 2 + Math.cos(rad(cLat)) * Math.cos(rad(lat)) * Math.sin(rad(lng - cLng) / 2) ** 2;
  const km = 2 * 6371 * Math.asin(Math.sqrt(a));
  return `${Number(km.toFixed(1))} km`;
}
