const ACCESS_KEY = "vendigo_access_token";
const REFRESH_KEY = "vendigo_refresh_token";

// Backend response shape is not final, so look in the common places.
function pick(data, field) {
  return data?.[field] ?? data?.session?.[field] ?? data?.data?.[field] ?? data?.data?.session?.[field] ?? null;
}

export const tokenStorage = {
  getAccess: () => sessionStorage.getItem(ACCESS_KEY),
  getRefresh: () => sessionStorage.getItem(REFRESH_KEY),
  saveFromResponse(data) {
    const access = pick(data, "access_token");
    const refresh = pick(data, "refresh_token");
    if (access) sessionStorage.setItem(ACCESS_KEY, access);
    if (refresh) sessionStorage.setItem(REFRESH_KEY, refresh);
    return Boolean(access);
  },
  clear() {
    sessionStorage.removeItem(ACCESS_KEY);
    sessionStorage.removeItem(REFRESH_KEY);
  },
};
