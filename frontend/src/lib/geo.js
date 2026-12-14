export const DEFAULT_CENTER = { lat: 17.444, lng: 78.38 }; // Hyderabad

/** Resolves with the device position. Rejects if unavailable, denied or too slow. */
export function getDevicePosition({ timeout = 8000 } = {}) {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject(new Error("Geolocation unsupported"));
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }),
      reject,
      { enableHighAccuracy: true, timeout, maximumAge: 60_000 },
    );
  });
}

export const formatDistance = (meters) =>
  meters == null ? "" : meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;
