export const formatDate = (d) => (d ? new Date(d).toLocaleDateString("en-IN") : "Not available");

export const formatPrice = (p) => (p === null || p === undefined || p === "" ? "N/A" : `₹${p}`);

// "Amoxycillin (500mg) + Clavulanic Acid (125mg)"
export const compositionText = (m, fallback = "Composition not available") => {
  if (!m || !m.short_composition1) return fallback;
  return m.short_composition2 ? `${m.short_composition1} + ${m.short_composition2}` : m.short_composition1;
};

// Same Haversine formula the original medicine page used.
export function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export const distanceText = (km) => (km < 1 ? `${Math.round(km * 1000)} m away` : `${km.toFixed(1)} km away`);

// Same email rule as the server (controllers/users.js)
export const EMAIL_RE = /^[A-Za-z0-9][A-Za-z0-9._%+-]*@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
