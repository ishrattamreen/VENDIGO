import { beforeEach, describe, expect, it } from "vitest";
import { tokenStorage } from "./tokenStorage";

beforeEach(() => sessionStorage.clear());

describe("tokenStorage", () => {
  it.each([
    [{ access_token: "a", refresh_token: "r" }],
    [{ session: { access_token: "a", refresh_token: "r" } }],
    [{ data: { session: { access_token: "a", refresh_token: "r" } } }],
  ])("finds tokens in %j", (payload) => {
    expect(tokenStorage.saveFromResponse(payload)).toBe(true);
    expect(tokenStorage.getAccess()).toBe("a");
    expect(tokenStorage.getRefresh()).toBe("r");
  });

  it("reports failure without an access token and clears on demand", () => {
    expect(tokenStorage.saveFromResponse({})).toBe(false);
    tokenStorage.saveFromResponse({ access_token: "a" });
    tokenStorage.clear();
    expect(tokenStorage.getAccess()).toBeNull();
  });
});
