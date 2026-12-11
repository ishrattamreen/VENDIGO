/**
 * /auth/me returns the account; the vendor profile may not exist yet (registration
 * is OTP first, profile second). Adjust here once the backend schema is final.
 */
export function extractVendor(me) {
  if (!me) return null;
  const vendor = me.vendor ?? (me.vendor_id ? { ...me, id: me.vendor_id } : null) ?? (me.name ? me : null);
  if (!vendor) return null;
  return {
    id: vendor.id ?? vendor.vendor_id,
    name: vendor.name,
    locality: vendor.locality ?? vendor.area ?? "",
    businessType: vendor.business_type ?? vendor.category ?? "",
    live: Boolean(vendor.is_live ?? vendor.live),
  };
}
