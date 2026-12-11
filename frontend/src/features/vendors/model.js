/** API vendor -> UI shape. The only place that knows the backend's field names. */
export const toVendor = (v) => ({
  id: v.id,
  name: v.display_name,
  category: v.vendor_category ?? "",
  area: v.locality ?? "",
  live: Boolean(v.is_live),
  lat: v.latitude ?? null,
  lng: v.longitude ?? null,
  products: v.products ?? "",
});
