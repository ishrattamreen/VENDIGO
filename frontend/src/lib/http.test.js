import axios from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, SESSION_EXPIRED_EVENT } from "./http";
import { tokenStorage } from "./tokenStorage";

/** Replaces the network. `respond(config)` returns { status, data }; returns the auth headers it saw. */
function useFakeNetwork(respond) {
  const seen = [];
  http.defaults.adapter = async (config) => {
    seen.push(config.headers.Authorization);
    const { status, data } = respond(config);
    const response = { status, data, statusText: "", headers: {}, config };
    if (status >= 400) throw new axios.AxiosError("failed", "ERR_BAD_REQUEST", config, {}, response);
    return response;
  };
  return seen;
}

const onlyAccepts = (token) => (config) =>
  config.headers.Authorization === `Bearer ${token}`
    ? { status: 200, data: { ok: true } }
    : { status: 401, data: { detail: "expired" } };

const slowRefresh = () =>
  vi
    .spyOn(axios, "post")
    .mockImplementation(
      () =>
        new Promise((resolve) => setTimeout(() => resolve({ data: { access_token: "new", refresh_token: "r2" } }), 20)),
    );

beforeEach(() => {
  sessionStorage.clear();
  tokenStorage.saveFromResponse({ access_token: "old", refresh_token: "r1" });
});
afterEach(() => vi.restoreAllMocks());

describe("http auth refresh", () => {
  it("refreshes an expired token once and retries the request with the new one", async () => {
    const post = vi.spyOn(axios, "post").mockResolvedValue({ data: { access_token: "new", refresh_token: "r2" } });
    const seen = useFakeNetwork(onlyAccepts("new"));

    const response = await http.get("/api/v1/vendors/me");

    expect(response.data).toEqual({ ok: true });
    expect(post).toHaveBeenCalledTimes(1);
    expect(post.mock.calls[0][1]).toEqual({ refresh_token: "r1" });
    expect(tokenStorage.getRefresh()).toBe("r2");
    expect(seen).toEqual(["Bearer old", "Bearer new"]);
  });

  it("shares a single refresh between parallel requests", async () => {
    const post = slowRefresh();
    useFakeNetwork(onlyAccepts("new"));

    await Promise.all([http.get("/a"), http.get("/b"), http.get("/c")]);

    expect(post).toHaveBeenCalledTimes(1);
  });

  it("signs the user out when the refresh fails", async () => {
    vi.spyOn(axios, "post").mockRejectedValue(new Error("refresh token revoked"));
    useFakeNetwork(onlyAccepts("never"));
    const expired = vi.fn();
    window.addEventListener(SESSION_EXPIRED_EVENT, expired);

    await expect(http.get("/api/v1/vendors/me")).rejects.toMatchObject({ response: { status: 401 } });

    expect(tokenStorage.getAccess()).toBeNull();
    expect(expired).toHaveBeenCalledTimes(1);
    window.removeEventListener(SESSION_EXPIRED_EVENT, expired);
  });

  it("does not try to refresh for requests that opt out (login, verify-otp)", async () => {
    const post = vi.spyOn(axios, "post");
    useFakeNetwork(() => ({ status: 401, data: { detail: "OTP verification failed" } }));

    await expect(http.post("/api/v1/auth/verify-otp", {}, { skipAuthRefresh: true })).rejects.toBeTruthy();

    expect(post).not.toHaveBeenCalled();
    expect(tokenStorage.getAccess()).toBe("old");
  });

  it("gives up if the retried request is rejected again", async () => {
    const post = vi.spyOn(axios, "post").mockResolvedValue({ data: { access_token: "new", refresh_token: "r2" } });
    useFakeNetwork(() => ({ status: 401, data: { detail: "still no" } }));

    await expect(http.get("/api/v1/vendors/me")).rejects.toMatchObject({ response: { status: 401 } });

    expect(post).toHaveBeenCalledTimes(1);
  });
});
